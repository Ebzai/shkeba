import crypto from "node:crypto";
import {
  createMatch,
  applyPlayCardAction,
  startNextRound as applyStartNextRoundAction,
  toPlayerView,
  type GameState,
  type PlayerView,
  type CardId,
  type GameMode,
  type GameEvent,
} from "@shkeba/game-engine";
import type {
  RoomStatus,
  SeatNumber,
  TeamNumber,
  RoomPlayerDTO,
  RoomDetailDTO,
} from "@shkeba/protocol";
import { type IMatchRepository } from "../persistence/match-repository.js";
import { MemoryMatchRepository } from "../persistence/memory-match-repository.js";
import { RecoveryService } from "../persistence/recovery-service.js";

export interface RoomPlayer {
  readonly playerId: string;
  username: string;
  avatarUrl?: string;
  seat: SeatNumber;
  team: TeamNumber;
  isHost: boolean;
  isConnected: boolean;
  socketId: string;
}

export interface Room {
  readonly roomId: string;
  readonly roomCode: string;
  hostPlayerId: string;
  status: RoomStatus;
  gameMode: GameMode;
  players: Map<string, RoomPlayer>;
  seats: [string | null, string | null, string | null, string | null];
  gameState?: GameState;
  processedActionIds: Set<string>;
  disconnectTimer?: NodeJS.Timeout;
  roundTransitionTimer?: NodeJS.Timeout;
  readonly createdAt: Date;
  updatedAt: Date;
}

export interface RoomActionResult<T = unknown> {
  readonly success: boolean;
  readonly room: Room;
  readonly data?: T;
  readonly events?: readonly GameEvent[];
}

export const DISCONNECT_GRACE_PERIOD_MS = 60_000; // 60 seconds
export const ROUND_TRANSITION_DELAY_MS = 50_000; // 50 seconds display duration before next round starts

export class RoomManager {
  private readonly rooms = new Map<string, Room>(); // roomId -> Room
  private readonly codeToRoomId = new Map<string, string>(); // roomCode -> roomId
  private readonly playerToRoomId = new Map<string, string>(); // playerId -> roomId
  private readonly socketToPlayerId = new Map<string, string>(); // socketId -> playerId
  private readonly repository: IMatchRepository;
  private readonly recoveryService: RecoveryService;

  constructor(repository?: IMatchRepository) {
    this.repository = repository || new MemoryMatchRepository();
    this.recoveryService = new RecoveryService(this.repository);
  }

  public getRepository(): IMatchRepository {
    return this.repository;
  }

  public getRecoveryService(): RecoveryService {
    return this.recoveryService;
  }

  /**
   * Generates a random, non-sequential 6-character room code (e.g., 'HX79KP').
   */
  private generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // excludes ambiguous chars like 0/O, 1/I
    let code = "";
    do {
      code = "";
      for (let i = 0; i < 6; i++) {
        const randomIndex = crypto.randomInt(0, chars.length);
        code += chars[randomIndex];
      }
    } while (this.codeToRoomId.has(code));
    return code;
  }

  public getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  public getRoomByCode(roomCode: string): Room | undefined {
    const roomId = this.codeToRoomId.get(roomCode.toUpperCase().trim());
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  public getPlayerRoom(playerId: string): Room | undefined {
    const roomId = this.playerToRoomId.get(playerId);
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  public getPlayerIdBySocket(socketId: string): string | undefined {
    return this.socketToPlayerId.get(socketId);
  }

  public bindSocketToPlayer(socketId: string, playerId: string): void {
    this.socketToPlayerId.set(socketId, playerId);
  }

  public unbindSocket(socketId: string): void {
    this.socketToPlayerId.delete(socketId);
  }

  /**
   * Creates a new lobby room and assigns seat 0 to the host.
   */
  public createRoom(
    hostPlayerId: string,
    username: string,
    socketId: string,
    avatarUrl?: string,
    gameMode: GameMode = "2v2"
  ): Room {
    // If player is already in a room, leave it first
    if (this.playerToRoomId.has(hostPlayerId)) {
      this.leaveRoom(hostPlayerId);
    }

    const roomId = `room_${crypto.randomUUID()}`;
    const roomCode = this.generateRoomCode();
    const now = new Date();

    const hostPlayer: RoomPlayer = {
      playerId: hostPlayerId,
      username: username || `Player_${hostPlayerId.slice(0, 6)}`,
      avatarUrl,
      seat: 0,
      team: 0,
      isHost: true,
      isConnected: true,
      socketId,
    };

    const room: Room = {
      roomId,
      roomCode,
      hostPlayerId,
      status: "lobby",
      gameMode,
      players: new Map([[hostPlayerId, hostPlayer]]),
      seats: [hostPlayerId, null, null, null],
      processedActionIds: new Set(),
      createdAt: now,
      updatedAt: now,
    };

    this.rooms.set(roomId, room);
    this.codeToRoomId.set(roomCode, roomId);
    this.playerToRoomId.set(hostPlayerId, roomId);
    this.bindSocketToPlayer(socketId, hostPlayerId);

    return room;
  }

  /**
   * Joins an existing room in lobby status. Assigns next available seat.
   */
  public joinRoom(
    roomCode: string,
    playerId: string,
    username: string,
    socketId: string,
    avatarUrl?: string
  ): Room {
    const room = this.getRoomByCode(roomCode);
    if (!room) {
      throw new Error("ROOM_NOT_FOUND");
    }

    // Check if player is already in this room (reconnection)
    if (room.players.has(playerId)) {
      const existing = room.players.get(playerId)!;
      existing.socketId = socketId;
      existing.isConnected = true;
      if (username) existing.username = username;
      if (avatarUrl) existing.avatarUrl = avatarUrl;
      this.bindSocketToPlayer(socketId, playerId);
      return room;
    }

    if (room.status !== "lobby") {
      throw new Error("MATCH_ALREADY_STARTED");
    }

    // If player is in another room, leave it first
    if (this.playerToRoomId.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const maxPlayers = room.gameMode === "1v1" ? 2 : 4;

    // Check if room is full
    if (room.players.size >= maxPlayers) {
      throw new Error("ROOM_FULL");
    }

    // Find first available seat within room's allowed capacity
    const availableSeatIndex = room.seats.findIndex(
      (seat, idx) => seat === null && idx < maxPlayers
    );
    if (availableSeatIndex === -1 || availableSeatIndex >= maxPlayers) {
      throw new Error("ROOM_FULL");
    }

    const seat = availableSeatIndex as SeatNumber;
    const team = (seat % 2) as TeamNumber;

    const newPlayer: RoomPlayer = {
      playerId,
      username: username || `Player_${playerId.slice(0, 6)}`,
      avatarUrl,
      seat,
      team,
      isHost: false,
      isConnected: true,
      socketId,
    };

    room.players.set(playerId, newPlayer);
    room.seats[seat] = playerId;
    room.updatedAt = new Date();

    this.playerToRoomId.set(playerId, room.roomId);
    this.bindSocketToPlayer(socketId, playerId);

    return room;
  }

  /**
   * Leaves a room.
   */
  public leaveRoom(playerId: string): { roomId: string; room?: Room; wasClosed: boolean } | null {
    const roomId = this.playerToRoomId.get(playerId);
    if (!roomId) return null;

    const room = this.rooms.get(roomId);
    if (!room) {
      this.playerToRoomId.delete(playerId);
      return null;
    }

    const player = room.players.get(playerId);
    if (!player) {
      this.playerToRoomId.delete(playerId);
      return null;
    }

    // Remove player from seats and map
    room.seats[player.seat] = null;
    room.players.delete(playerId);
    this.playerToRoomId.delete(playerId);
    room.updatedAt = new Date();

    // If room is empty, close it
    if (room.players.size === 0) {
      if (room.disconnectTimer) clearTimeout(room.disconnectTimer);
      if (room.roundTransitionTimer) clearTimeout(room.roundTransitionTimer);
      this.rooms.delete(roomId);
      this.codeToRoomId.delete(room.roomCode);
      return { roomId, wasClosed: true };
    }

    // If host left, assign host to the next player
    if (room.hostPlayerId === playerId) {
      const nextHost = room.players.values().next().value;
      if (nextHost) {
        nextHost.isHost = true;
        room.hostPlayerId = nextHost.playerId;
      }
    }

    return { roomId, room, wasClosed: false };
  }

  /**
   * Starts a match in the room using pure Game Engine and persists initial state.
   * Requires exactly 2 players for 1v1, or 4 players for 2v2.
   */
  public async startMatch(
    roomId: string,
    requesterPlayerId: string
  ): Promise<{ room: Room; events: readonly GameEvent[] }> {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error("ROOM_NOT_FOUND");
    }

    if (room.hostPlayerId !== requesterPlayerId) {
      throw new Error("NOT_ROOM_HOST");
    }

    if (room.status !== "lobby") {
      throw new Error("MATCH_ALREADY_STARTED");
    }

    const requiredPlayers = room.gameMode === "1v1" ? 2 : 4;

    if (room.players.size !== requiredPlayers) {
      throw new Error("NOT_ENOUGH_PLAYERS");
    }

    // Ensure all required seats are occupied
    for (let i = 0; i < requiredPlayers; i++) {
      if (room.seats[i] === null) {
        throw new Error("NOT_ENOUGH_PLAYERS");
      }
    }

    // Call Game Engine createMatch with room's gameMode
    const matchResult = createMatch({
      matchId: roomId,
      initialDealerSeat: 0,
      gameMode: room.gameMode,
    });

    // Persist match and initial snapshot BEFORE confirming start
    await this.repository.createMatch(roomId, roomId, matchResult.state);

    room.status = "in_match";
    room.gameState = matchResult.state;
    room.processedActionIds.clear();
    room.updatedAt = new Date();

    return {
      room,
      events: matchResult.events,
    };
  }

  /**
   * Executes a playCard action from a player via Game Engine.
   * Strict invariant: Persists snapshot to database BEFORE updating memory or broadcasting.
   */
  public async playCard(
    roomId: string,
    playerId: string,
    payload: {
      cardId: string;
      selectedTableCardIds: readonly string[];
      expectedStateVersion: number;
      clientActionId: string;
    }
  ): Promise<{ room: Room; events: readonly GameEvent[] }> {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error("ROOM_NOT_FOUND");
    }

    if (room.status === "paused") {
      throw new Error("MATCH_PAUSED");
    }

    if (room.status === "abandoned" || room.status === "closed") {
      throw new Error("MATCH_FINISHED");
    }

    if (room.status !== "in_match" || !room.gameState) {
      throw new Error("MATCH_NOT_STARTED");
    }

    const player = room.players.get(playerId);
    if (!player) {
      throw new Error("NOT_IN_ROOM");
    }

    // Prevent duplicate action execution (replay attack)
    if (room.processedActionIds.has(payload.clientActionId)) {
      throw new Error("DUPLICATE_ACTION");
    }

    // Validate turn
    if (room.gameState.turnSeat !== player.seat) {
      throw new Error("NOT_YOUR_TURN");
    }

    // Call pure Game Engine to compute next state
    const actionResult = applyPlayCardAction(room.gameState, {
      seat: player.seat,
      cardId: payload.cardId as CardId,
      selectedTableCardIds: payload.selectedTableCardIds as CardId[],
      expectedStateVersion: payload.expectedStateVersion,
      clientActionId: payload.clientActionId,
    });

    // -------------------------------------------------------------------------
    // CRITICAL: PERSISTENCE BEFORE BROADCAST
    // Save snapshot to database. If persistence fails, throw error immediately
    // without updating in-memory state or recording action ID.
    // -------------------------------------------------------------------------
    await this.repository.saveMatchSnapshot(roomId, actionResult.state);

    // If a round has just completed in this turn, record round result
    if (
      actionResult.state.roundScoreHistory.length >
      room.gameState.roundScoreHistory.length
    ) {
      const latestRoundBreakdown =
        actionResult.state.roundScoreHistory[
          actionResult.state.roundScoreHistory.length - 1
        ];
      await this.repository.saveRoundResult(
        roomId,
        latestRoundBreakdown,
        actionResult.state.matchScoreByTeam[0],
        actionResult.state.matchScoreByTeam[1]
      );
    }

    // Only update memory after persistence succeeds
    room.processedActionIds.add(payload.clientActionId);
    room.gameState = actionResult.state;
    room.updatedAt = new Date();

    if (actionResult.state.phase === "MATCH_FINISHED") {
      room.status = "closed";
    }

    return {
      room,
      events: actionResult.events,
    };
  }

  /**
   * Authoritatively advances the match to the next round when state.phase === "ROUND_ENDED".
   * Rotates dealer according to official rules, prepares a fresh 40-card deck,
   * starts Deal 1 of Round N+1, deals 4 table cards and 3 hand cards to each player.
   */
  public async startNextRound(
    roomId: string
  ): Promise<{ room: Room; events: readonly GameEvent[] }> {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error("ROOM_NOT_FOUND");
    }

    if (room.status === "paused") {
      throw new Error("MATCH_PAUSED");
    }

    if (room.status === "abandoned" || room.status === "closed") {
      throw new Error("MATCH_FINISHED");
    }

    if (room.status !== "in_match" || !room.gameState) {
      throw new Error("MATCH_NOT_STARTED");
    }

    if (room.gameState.phase !== "ROUND_ENDED") {
      throw new Error(
        `CANNOT_START_NEXT_ROUND_IN_PHASE_${room.gameState.phase}`
      );
    }

    // Call pure deterministic Game Engine to compute the new round state
    const nextRoundResult = applyStartNextRoundAction(room.gameState);

    // CRITICAL: Save snapshot to repository before updating in-memory state
    await this.repository.saveMatchSnapshot(roomId, nextRoundResult.state);

    room.gameState = nextRoundResult.state;
    room.updatedAt = new Date();

    return {
      room,
      events: nextRoundResult.events,
    };
  }

  /**
   * Recovers a match from repository storage.
   */
  public async recoverMatch(roomId: string): Promise<Room | null> {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const recovered = await this.recoveryService.recoverMatch(roomId);
    const restoredState = this.recoveryService.restoreState(
      room.gameState,
      recovered
    );

    room.gameState = restoredState;
    room.status = restoredState.phase === "MATCH_FINISHED" ? "closed" : "in_match";
    room.updatedAt = new Date();

    return room;
  }

  /**
   * Handles player socket disconnection during active match or lobby.
   */
  public handleDisconnect(
    socketId: string,
    onAbandoned?: (room: Room) => void
  ): { room: Room; player: RoomPlayer; wasPaused: boolean } | null {
    const playerId = this.socketToPlayerId.get(socketId);
    if (!playerId) return null;

    this.unbindSocket(socketId);

    const roomId = this.playerToRoomId.get(playerId);
    if (!roomId) return null;

    const room = this.rooms.get(roomId);
    if (!room) return null;

    const player = room.players.get(playerId);
    if (!player) return null;

    player.isConnected = false;
    room.updatedAt = new Date();

    let wasPaused = false;

    // If match is active, pause game and start grace period
    if (room.status === "in_match") {
      room.status = "paused";
      wasPaused = true;

      // Update match status in repository asynchronously
      this.repository.updateMatchStatus(roomId, "paused").catch(() => {});

      if (room.disconnectTimer) clearTimeout(room.disconnectTimer);

      room.disconnectTimer = setTimeout(() => {
        if (room.status === "paused") {
          room.status = "abandoned";
          room.updatedAt = new Date();
          this.repository.updateMatchStatus(roomId, "abandoned").catch(() => {});
          if (onAbandoned) onAbandoned(room);
        }
      }, DISCONNECT_GRACE_PERIOD_MS);
    }

    return { room, player, wasPaused };
  }

  /**
   * Handles player reconnecting with valid JWT.
   */
  public handleReconnect(
    playerId: string,
    socketId: string
  ): { room: Room; player: RoomPlayer; wasResumed: boolean; playerView?: PlayerView } | null {
    const roomId = this.playerToRoomId.get(playerId);
    if (!roomId) return null;

    const room = this.rooms.get(roomId);
    if (!room) return null;

    const player = room.players.get(playerId);
    if (!player) return null;

    player.socketId = socketId;
    player.isConnected = true;
    this.bindSocketToPlayer(socketId, playerId);
    room.updatedAt = new Date();

    let wasResumed = false;

    // Check if all players are now connected to resume match
    if (room.status === "paused") {
      const allConnected = Array.from(room.players.values()).every((p) => p.isConnected);
      if (allConnected) {
        if (room.disconnectTimer) {
          clearTimeout(room.disconnectTimer);
          room.disconnectTimer = undefined;
        }
        room.status = "in_match";
        wasResumed = true;
        this.repository.updateMatchStatus(roomId, "in_progress").catch(() => {});
      }
    }

    let playerView: PlayerView | undefined;
    if (room.gameState) {
      playerView = toPlayerView(room.gameState, player.seat);
    }

    return { room, player, wasResumed, playerView };
  }

  /**
   * Formats a RoomDetailDTO for a specific viewer.
   */
  public getRoomDetailDTO(roomId: string, forPlayerId?: string): RoomDetailDTO | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const playersDTO: RoomPlayerDTO[] = Array.from(room.players.values()).map((p) => ({
      playerId: p.playerId,
      username: p.username,
      avatarUrl: p.avatarUrl,
      seat: p.seat,
      team: p.team,
      isHost: p.isHost,
      isConnected: p.isConnected,
    }));

    const viewingPlayer = forPlayerId ? room.players.get(forPlayerId) : undefined;
    const maxPlayers = room.gameMode === "1v1" ? 2 : 4;

    return {
      roomId: room.roomId,
      roomCode: room.roomCode,
      hostPlayerId: room.hostPlayerId,
      status: room.status,
      gameMode: room.gameMode,
      players: playersDTO,
      maxPlayers,
      requiredPlayersForMatch: maxPlayers,
      createdAt: room.createdAt.toISOString(),
      mySeat: viewingPlayer?.seat,
      myTeam: viewingPlayer?.team,
    };
  }
}
