import http from "node:http";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { toPlayerView } from "@shkeba/game-engine";
import {
  SOCKET_EVENTS,
  PROTOCOL_VERSION,
  CreateRoomPayloadSchema,
  JoinRoomPayloadSchema,
  PlayCardPayloadSchema,
  SendEmotePayloadSchema,
  type ProtocolErrorCode,
  type ProtocolErrorDTO,
} from "@shkeba/protocol";
import { verifySupabaseToken, type AuthenticatedUser } from "./auth/jwt.js";
import { MemoryRateLimiter } from "./middleware/rate-limiter.js";
import { RoomManager, type Room, ROUND_TRANSITION_DELAY_MS } from "./rooms/room-manager.js";
import { type IMatchRepository } from "./persistence/match-repository.js";
import { MemoryMatchRepository } from "./persistence/memory-match-repository.js";
import { SupabaseMatchRepository } from "./persistence/supabase-match-repository.js";
import { getSupabaseAdminClient } from "./db/supabase-client.js";

export interface ServerInstance {
  readonly httpServer: http.Server;
  readonly io: SocketIOServer;
  readonly roomManager: RoomManager;
  readonly rateLimiter: MemoryRateLimiter;
  readonly close: () => Promise<void>;
}

export interface SocketData {
  user: AuthenticatedUser;
  roomId?: string;
}

export interface GameServerOptions {
  port?: number;
  repository?: IMatchRepository;
}

/**
 * Creates and configures the Shkeba HTTP and Socket.IO Server.
 */
export function createGameServer(options?: number | GameServerOptions): ServerInstance {
  const port = typeof options === "number" ? options : options?.port ?? 4000;
  
  let repository: IMatchRepository;
  if (typeof options === "object" && options?.repository) {
    repository = options.repository;
  } else {
    const adminClient = getSupabaseAdminClient();
    if (adminClient) {
      repository = new SupabaseMatchRepository(adminClient);
    } else {
      repository = new MemoryMatchRepository();
    }
  }

  const roomManager = new RoomManager(repository);
  const rateLimiter = new MemoryRateLimiter();

  const httpServer = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        status: "ok",
        service: "shkeba-game-server",
        protocolVersion: PROTOCOL_VERSION,
        timestamp: new Date().toISOString(),
      })
    );
  });

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*", // Configurable for production
      methods: ["GET", "POST"],
    },
    maxHttpBufferSize: 1e6, // 1 MB payload limit
    pingTimeout: 20000,
    pingInterval: 10000,
  });

  // Helper to emit standard Protocol errors (without leaking sensitive details)
  function emitSocketError(
    socket: Socket,
    code: ProtocolErrorCode,
    message: string,
    details?: unknown
  ) {
    const errorDto: ProtocolErrorDTO = {
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
    };
    socket.emit(SOCKET_EVENTS.SERVER.GAME_ERROR, errorDto);
  }

  // Helper to broadcast personalized PlayerViews to all players in a room
  function broadcastPlayerViews(room: Room) {
    if (!room.gameState) return;

    for (const player of room.players.values()) {
      if (player.isConnected && player.socketId) {
        const playerSocket = io.sockets.sockets.get(player.socketId);
        if (playerSocket) {
          const view = toPlayerView(room.gameState, player.seat);
          playerSocket.emit(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, view);
        }
      }
    }
  }

  // Helper to broadcast RoomDetailDTO to all players in a room
  function broadcastRoomUpdated(room: Room) {
    for (const player of room.players.values()) {
      if (player.isConnected && player.socketId) {
        const playerSocket = io.sockets.sockets.get(player.socketId);
        if (playerSocket) {
          const detail = roomManager.getRoomDetailDTO(room.roomId, player.playerId);
          playerSocket.emit(SOCKET_EVENTS.SERVER.ROOM_UPDATED, detail);
        }
      }
    }
  }

  // 1. Authentication Middleware on Handshake
  io.use(async (socket, next) => {
    try {
      const auth = socket.handshake.auth || {};
      const headers = socket.handshake.headers || {};

      let token: string | undefined = auth.token;
      if (!token && typeof headers.authorization === "string") {
        const parts = headers.authorization.split(" ");
        if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
          token = parts[1];
        }
      }

      if (!token) {
        return next(new Error("UNAUTHORIZED: Missing authentication token"));
      }

      const user = await verifySupabaseToken(token);
      const customUsername = typeof auth.username === "string" && auth.username.trim().length > 0 ? auth.username.trim() : undefined;
      if (customUsername && user.role === "anon") {
        (user as { username: string }).username = customUsername;
      }
      (socket.data as SocketData).user = user;
      next();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication error";
      next(new Error(`INVALID_TOKEN: ${msg}`));
    }
  });

  // 2. Connection and Event Handling
  io.on("connection", (socket: Socket<any, any, any, SocketData>) => {
    const user = socket.data.user;

    // Check for reconnect to existing active game or lobby
    const existingRoom = roomManager.getPlayerRoom(user.userId);
    if (existingRoom) {
      socket.join(existingRoom.roomId);
      socket.data.roomId = existingRoom.roomId;

      const reconnectResult = roomManager.handleReconnect(user.userId, socket.id);
      if (reconnectResult) {
        broadcastRoomUpdated(existingRoom);

        if (reconnectResult.wasResumed) {
          io.to(existingRoom.roomId).emit(SOCKET_EVENTS.SERVER.MATCH_RESUMED, {
            roomId: existingRoom.roomId,
            resumedByPlayerId: user.userId,
          });
        }

        if (reconnectResult.playerView) {
          socket.emit(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, reconnectResult.playerView);
        }
      }
    }

    // -------------------------------------------------------------
    // CREATE ROOM
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.ROOM_CREATE, (rawPayload: unknown) => {
      try {
        if (!rateLimiter.isAllowed(user.userId, "room:create")) {
          return emitSocketError(socket, "RATE_LIMITED", "Too many room creation requests.");
        }

        const parseResult = CreateRoomPayloadSchema.safeParse(rawPayload || {});
        if (!parseResult.success) {
          return emitSocketError(
            socket,
            "INVALID_PAYLOAD",
            "Invalid create room payload",
            parseResult.error.format()
          );
        }

        const username = parseResult.data.username || user.username;
        const avatarUrl = parseResult.data.avatarUrl || user.avatarUrl;
        const gameMode = parseResult.data.gameMode || "2v2";
        const room = roomManager.createRoom(user.userId, username, socket.id, avatarUrl, gameMode);

        socket.join(room.roomId);
        socket.data.roomId = room.roomId;

        const detail = roomManager.getRoomDetailDTO(room.roomId, user.userId);
        socket.emit(SOCKET_EVENTS.SERVER.ROOM_UPDATED, detail);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Internal error";
        emitSocketError(socket, "INTERNAL_ERROR", msg);
      }
    });

    // -------------------------------------------------------------
    // JOIN ROOM
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.ROOM_JOIN, (rawPayload: unknown) => {
      try {
        if (!rateLimiter.isAllowed(user.userId, "room:join")) {
          return emitSocketError(socket, "RATE_LIMITED", "Too many room join requests.");
        }

        const parseResult = JoinRoomPayloadSchema.safeParse(rawPayload);
        if (!parseResult.success) {
          return emitSocketError(
            socket,
            "INVALID_PAYLOAD",
            "Invalid join room payload",
            parseResult.error.format()
          );
        }

        const username = parseResult.data.username || user.username;
        const avatarUrl = parseResult.data.avatarUrl || user.avatarUrl;
        const room = roomManager.joinRoom(
          parseResult.data.roomCode,
          user.userId,
          username,
          socket.id,
          avatarUrl
        );

        socket.join(room.roomId);
        socket.data.roomId = room.roomId;
        broadcastRoomUpdated(room);

        if (room.gameState) {
          const player = room.players.get(user.userId);
          if (player) {
            socket.emit(
              SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED,
              toPlayerView(room.gameState, player.seat)
            );
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Join room failed";
        if (msg === "ROOM_NOT_FOUND") {
          return emitSocketError(socket, "ROOM_NOT_FOUND", "Room code not found.");
        }
        if (msg === "ROOM_FULL") {
          return emitSocketError(socket, "ROOM_FULL", "Room is already full (4 players max).");
        }
        if (msg === "MATCH_ALREADY_STARTED") {
          return emitSocketError(
            socket,
            "MATCH_ALREADY_STARTED",
            "Match has already started in this room."
          );
        }
        emitSocketError(socket, "INTERNAL_ERROR", msg);
      }
    });

    // -------------------------------------------------------------
    // LEAVE ROOM
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.ROOM_LEAVE, () => {
      try {
        const leaveResult = roomManager.leaveRoom(user.userId);
        if (!leaveResult) return;

        socket.leave(leaveResult.roomId);
        socket.data.roomId = undefined;

        socket.emit(SOCKET_EVENTS.SERVER.ROOM_LEFT, { roomId: leaveResult.roomId });

        if (!leaveResult.wasClosed && leaveResult.room) {
          broadcastRoomUpdated(leaveResult.room);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Leave room error";
        emitSocketError(socket, "INTERNAL_ERROR", msg);
      }
    });

    // -------------------------------------------------------------
    // START MATCH (Host only, 4 players required)
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.MATCH_START, async () => {
      try {
        const roomId = socket.data.roomId || roomManager.getPlayerRoom(user.userId)?.roomId;
        if (!roomId) {
          return emitSocketError(socket, "NOT_IN_ROOM", "You are not in any room.");
        }

        const startResult = await roomManager.startMatch(roomId, user.userId);

        io.to(roomId).emit(SOCKET_EVENTS.SERVER.MATCH_STARTED, {
          roomId,
          rulesVersion: startResult.room.gameState?.rulesVersion,
        });

        // Broadcast initial deal events
        io.to(roomId).emit(SOCKET_EVENTS.SERVER.GAME_EVENTS, startResult.events);

        // Broadcast player views
        broadcastPlayerViews(startResult.room);
        broadcastRoomUpdated(startResult.room);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Start match failed";
        if (msg === "NOT_ROOM_HOST") {
          return emitSocketError(socket, "NOT_ROOM_HOST", "Only room host can start match.");
        }
        if (msg === "NOT_ENOUGH_PLAYERS") {
          return emitSocketError(
            socket,
            "NOT_ENOUGH_PLAYERS",
            "4 players are required to start the match."
          );
        }
        if (msg === "MATCH_ALREADY_STARTED") {
          return emitSocketError(
            socket,
            "MATCH_ALREADY_STARTED",
            "Match has already started."
          );
        }
        emitSocketError(socket, "INTERNAL_ERROR", msg);
      }
    });

    // -------------------------------------------------------------
    // PLAY CARD
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, async (rawPayload: unknown) => {
      try {
        if (!rateLimiter.isAllowed(user.userId, "game:play_card")) {
          return emitSocketError(socket, "RATE_LIMITED", "Too many actions submitted.");
        }

        const parseResult = PlayCardPayloadSchema.safeParse(rawPayload);
        if (!parseResult.success) {
          return emitSocketError(
            socket,
            "INVALID_PAYLOAD",
            "Invalid play card payload",
            parseResult.error.format()
          );
        }

        const roomId = socket.data.roomId || roomManager.getPlayerRoom(user.userId)?.roomId;
        if (!roomId) {
          return emitSocketError(socket, "NOT_IN_ROOM", "You are not currently in a room.");
        }

        // -------------------------------------------------------------------
        // RoomManager.playCard handles:
        // 1. Engine computation
        // 2. Database snapshot persistence
        // ONLY if persistence succeeds, the method returns playResult.
        // If persistence throws, it is caught below and NO BROADCAST occurs!
        // -------------------------------------------------------------------
        const playResult = await roomManager.playCard(roomId, user.userId, parseResult.data);

        // Broadcast domain events to the room
        io.to(roomId).emit(SOCKET_EVENTS.SERVER.GAME_EVENTS, playResult.events);

        // Broadcast personalized PlayerViews to all players
        broadcastPlayerViews(playResult.room);

        if (playResult.room.status === "closed") {
          broadcastRoomUpdated(playResult.room);
        }

        // -------------------------------------------------------------
        // AUTOMATIC ROUND TRANSITION (50 Seconds Result Display)
        // If a round completes and match is NOT concluded, schedule
        // authoritative transition to start Deal 1 of the next round.
        // -------------------------------------------------------------
        if (
          playResult.room.status === "in_match" &&
          playResult.room.gameState?.phase === "ROUND_ENDED" &&
          playResult.room.gameState.winnerTeam === null
        ) {
          if (playResult.room.roundTransitionTimer) {
            clearTimeout(playResult.room.roundTransitionTimer);
          }

          playResult.room.roundTransitionTimer = setTimeout(async () => {
            try {
              const currentRoom = roomManager.getRoom(roomId);
              if (
                currentRoom &&
                currentRoom.status === "in_match" &&
                currentRoom.gameState?.phase === "ROUND_ENDED" &&
                currentRoom.gameState.winnerTeam === null
              ) {
                const nextRoundResult = await roomManager.startNextRound(roomId);

                // Broadcast DEAL_STARTED events for the new round
                io.to(roomId).emit(
                  SOCKET_EVENTS.SERVER.GAME_EVENTS,
                  nextRoundResult.events
                );

                // Broadcast new PlayerViews and room details
                broadcastPlayerViews(nextRoundResult.room);
                broadcastRoomUpdated(nextRoundResult.room);
              }
            } catch (transitionErr: unknown) {
              console.error(`[Round Transition Error in room ${roomId}]:`, transitionErr);
            } finally {
              const currentRoom = roomManager.getRoom(roomId);
              if (currentRoom) {
                currentRoom.roundTransitionTimer = undefined;
              }
            }
          }, ROUND_TRANSITION_DELAY_MS);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Play card error";
        if (msg === "NOT_YOUR_TURN") {
          return emitSocketError(socket, "NOT_YOUR_TURN", "It is not your turn.");
        }
        if (msg === "DUPLICATE_ACTION") {
          return emitSocketError(
            socket,
            "DUPLICATE_ACTION",
            "This action has already been processed."
          );
        }
        if (msg === "MATCH_NOT_STARTED") {
          return emitSocketError(socket, "MATCH_NOT_STARTED", "Match is not in progress.");
        }
        if (msg === "MATCH_PAUSED") {
          return emitSocketError(
            socket,
            "MATCH_PAUSED",
            "Match is paused waiting for disconnected player."
          );
        }
        if (msg === "MATCH_FINISHED") {
          return emitSocketError(socket, "MATCH_FINISHED", "Match has already concluded.");
        }
        if (msg.includes("INVALID_STATE_VERSION")) {
          return emitSocketError(socket, "STALE_STATE", "Your state version is out of sync.");
        }
        if (msg.includes("MATCHING_CAPTURE_REQUIRED")) {
          return emitSocketError(
            socket,
            "INVALID_ACTION",
            "A matching card exists on the table; you must capture a matching card."
          );
        }
        if (msg.includes("INVALID_SUM") || msg.includes("INVALID_CAPTURE")) {
          return emitSocketError(socket, "INVALID_ACTION", msg);
        }
        if (msg.includes("CARD_NOT_IN_HAND")) {
          return emitSocketError(socket, "INVALID_ACTION", "Selected card is not in your hand.");
        }
        if (msg.includes("PERSISTENCE_FAILURE") || msg.includes("DB_")) {
          return emitSocketError(socket, "INTERNAL_ERROR", "Failed to persist state snapshot.");
        }
        emitSocketError(socket, "INVALID_ACTION", msg);
      }
    });

    // -------------------------------------------------------------
    // CHAT / EMOTE (Rate limited, Whitelist only, Broadcast to Room)
    // -------------------------------------------------------------
    socket.on(SOCKET_EVENTS.CLIENT.CHAT_SEND_EMOTE, (rawPayload: unknown) => {
      try {
        if (!rateLimiter.isAllowed(user.userId, "chat:send_emote")) {
          return emitSocketError(socket, "RATE_LIMITED", "Please wait before sending another emote.");
        }

        const parseResult = SendEmotePayloadSchema.safeParse(rawPayload);
        if (!parseResult.success) {
          return emitSocketError(
            socket,
            "INVALID_PAYLOAD",
            "Invalid or unapproved emote",
            parseResult.error.format()
          );
        }

        const room = roomManager.getPlayerRoom(user.userId);
        if (!room) {
          return emitSocketError(socket, "NOT_IN_ROOM", "You must be in a room to send emotes.");
        }

        const player = room.players.get(user.userId);
        if (!player) {
          return emitSocketError(socket, "NOT_IN_ROOM", "Player not found in room.");
        }

        io.to(room.roomId).emit(SOCKET_EVENTS.SERVER.CHAT_EMOTE_RECEIVED, {
          playerId: user.userId,
          seat: player.seat,
          username: user.username,
          emote: parseResult.data.emote,
          timestamp: new Date().toISOString(),
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Emote error";
        emitSocketError(socket, "INTERNAL_ERROR", msg);
      }
    });

    // -------------------------------------------------------------
    // DISCONNECT
    // -------------------------------------------------------------
    socket.on("disconnect", () => {
      const disconnectResult = roomManager.handleDisconnect(socket.id, (abandonedRoom) => {
        io.to(abandonedRoom.roomId).emit(SOCKET_EVENTS.SERVER.MATCH_ABANDONED, {
          roomId: abandonedRoom.roomId,
          reason: "Player failed to reconnect within grace period.",
        });
        broadcastRoomUpdated(abandonedRoom);
      });

      if (disconnectResult) {
        broadcastRoomUpdated(disconnectResult.room);

        if (disconnectResult.wasPaused) {
          io.to(disconnectResult.room.roomId).emit(SOCKET_EVENTS.SERVER.MATCH_PAUSED, {
            roomId: disconnectResult.room.roomId,
            disconnectedPlayerId: user.userId,
            gracePeriodMs: 60000,
          });
        }
      }
    });
  });

  return {
    httpServer,
    io,
    roomManager,
    rateLimiter,
    close: () =>
      new Promise<void>((resolve) => {
        io.close(() => {
          httpServer.close(() => resolve());
        });
      }),
  };
}
