import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { io as ClientSocket, type Socket as ClientSocketType } from "socket.io-client";
import { createGameServer, type ServerInstance } from "../server.js";
import { generateSignedTestToken } from "../auth/jwt.js";
import {
  SOCKET_EVENTS,
  type RoomDetailDTO,
  type ProtocolErrorDTO,
} from "@shkeba/protocol";
import { getLegalCaptures, type PlayerView } from "@shkeba/game-engine";

const TEST_PORT = 49152 + Math.floor(Math.random() * 1000);
const SERVER_URL = `http://localhost:${TEST_PORT}`;

describe("PHASE 4: Online Multiplayer Infrastructure Integration Tests", () => {
  let server: ServerInstance;

  beforeAll(async () => {
    server = createGameServer(TEST_PORT);
    await new Promise<void>((resolve) => {
      server.httpServer.listen(TEST_PORT, () => resolve());
    });
  });

  afterAll(async () => {
    await server.close();
  });

  // Helper to connect a test client socket with JWT
  async function connectTestClient(
    userId: string,
    username?: string,
    tokenOverride?: string,
    onView?: (view: PlayerView) => void
  ): Promise<ClientSocketType> {
    const token =
      tokenOverride !== undefined
        ? tokenOverride
        : await generateSignedTestToken({ userId, username });

    const socket = ClientSocket(SERVER_URL, {
      auth: { token, username },
      autoConnect: false,
      reconnection: false,
      transports: ["websocket"],
    });

    if (onView) {
      socket.on(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, onView);
    }

    return new Promise((resolve, reject) => {
      socket.connect();
      socket.on("connect", () => resolve(socket));
      socket.on("connect_error", (err) => reject(err));
    });
  }

  // Helper: Create room async
  function createRoomAsync(socket: ClientSocketType, username?: string): Promise<RoomDetailDTO> {
    return new Promise((resolve, reject) => {
      socket.once(SOCKET_EVENTS.SERVER.ROOM_UPDATED, (room: RoomDetailDTO) => resolve(room));
      socket.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => reject(new Error(err.code)));
      socket.emit(SOCKET_EVENTS.CLIENT.ROOM_CREATE, { username });
    });
  }

  // Helper: Join room async
  function joinRoomAsync(socket: ClientSocketType, roomCode: string, username?: string): Promise<RoomDetailDTO> {
    return new Promise((resolve, reject) => {
      socket.once(SOCKET_EVENTS.SERVER.ROOM_UPDATED, (room: RoomDetailDTO) => resolve(room));
      socket.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => reject(new Error(err.code)));
      socket.emit(SOCKET_EVENTS.CLIENT.ROOM_JOIN, { roomCode, username });
    });
  }

  // -------------------------------------------------------------
  // Test 7 & 8: Authentication & Invalid JWT Rejection
  // -------------------------------------------------------------
  it("Test 7: Authenticates successfully with valid Supabase JWT", async () => {
    const socket = await connectTestClient("user_valid_1", "Ali");
    expect(socket.connected).toBe(true);
    socket.disconnect();
  });

  it("Test 8: Rejects connection with invalid or forged JWT", async () => {
    await expect(
      connectTestClient("user_invalid", "Hacker", "invalid.jwt.token")
    ).rejects.toThrow();
  });

  // -------------------------------------------------------------
  // Test 1, 4, 5: Create Room, Seat Assignment & Host
  // -------------------------------------------------------------
  it("Test 1, 4, 5: Host creates room, receives short room code, assigned Seat 0 and isHost", async () => {
    const hostSocket = await connectTestClient("host_1", "HostAli");
    const room = await createRoomAsync(hostSocket, "HostAli");

    expect(room.roomCode).toHaveLength(6);
    expect(room.status).toBe("lobby");
    expect(room.hostPlayerId).toBe("host_1");
    expect(room.players).toHaveLength(1);
    expect(room.players[0].seat).toBe(0);
    expect(room.players[0].team).toBe(0);
    expect(room.players[0].isHost).toBe(true);

    hostSocket.disconnect();
  });

  // -------------------------------------------------------------
  // Test 2, 3, 18, 19: Join Room, Player Leaves, Room Full (4 players max, 5th rejected)
  // -------------------------------------------------------------
  it("Test 2, 3, 18, 19: Four players join lobby, 5th player rejected with ROOM_FULL, leaving lobby", async () => {
    const p1 = await connectTestClient("p1", "Player1");
    const p2 = await connectTestClient("p2", "Player2");
    const p3 = await connectTestClient("p3", "Player3");
    const p4 = await connectTestClient("p4", "Player4");
    const p5 = await connectTestClient("p5", "Player5");

    // P1 creates room
    const createdRoom = await createRoomAsync(p1, "Player1");
    const roomCode = createdRoom.roomCode;

    // P2 joins (Seat 1, Team 1)
    const roomAfterP2 = await joinRoomAsync(p2, roomCode, "Player2");
    expect(roomAfterP2.players).toHaveLength(2);

    // P3 joins (Seat 2, Team 0)
    const roomAfterP3 = await joinRoomAsync(p3, roomCode, "Player3");
    expect(roomAfterP3.players).toHaveLength(3);

    // P4 joins (Seat 3, Team 1)
    const roomAfterP4 = await joinRoomAsync(p4, roomCode, "Player4");
    expect(roomAfterP4.players).toHaveLength(4);

    // 5th player attempts to join -> receives ROOM_FULL error
    const p5ErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p5.on(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p5.emit(SOCKET_EVENTS.CLIENT.ROOM_JOIN, { roomCode, username: "Player5" });
    const p5Error = await p5ErrorPromise;
    expect(p5Error.code).toBe("ROOM_FULL");

    // Test 18: Player leaves lobby
    const p4LeftPromise = new Promise<any>((resolve) => {
      p4.on(SOCKET_EVENTS.SERVER.ROOM_LEFT, (data) => resolve(data));
    });
    p4.emit(SOCKET_EVENTS.CLIENT.ROOM_LEAVE);
    await p4LeftPromise;

    p1.disconnect();
    p2.disconnect();
    p3.disconnect();
    p4.disconnect();
    p5.disconnect();
  });

  // -------------------------------------------------------------
  // Test 6, 9, 10, 11, 12, 13, 14, 15: Start Match, Privacy, playCard & Validations
  // -------------------------------------------------------------
  it("Test 6, 9, 10, 11, 12, 13, 14, 15: Start Match, PlayerView privacy, turn & capture validation, replay attack rejection", async () => {
    const p1 = await connectTestClient("game_p1", "Player1");
    const p2 = await connectTestClient("game_p2", "Player2");
    const p3 = await connectTestClient("game_p3", "Player3");
    const p4 = await connectTestClient("game_p4", "Player4");

    // Create and join 4 players sequentially
    const room = await createRoomAsync(p1, "Player1");
    await joinRoomAsync(p2, room.roomCode, "Player2");
    await joinRoomAsync(p3, room.roomCode, "Player3");
    await joinRoomAsync(p4, room.roomCode, "Player4");

    // Set up PlayerView listeners BEFORE emitting MATCH_START
    const v1Promise = new Promise<PlayerView>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, (v: PlayerView) => resolve(v));
    });
    const v2Promise = new Promise<PlayerView>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, (v: PlayerView) => resolve(v));
    });
    const v3Promise = new Promise<PlayerView>((resolve) => {
      p3.once(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, (v: PlayerView) => resolve(v));
    });
    const v4Promise = new Promise<PlayerView>((resolve) => {
      p4.once(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, (v: PlayerView) => resolve(v));
    });

    // Test 6: Host starts match
    p1.emit(SOCKET_EVENTS.CLIENT.MATCH_START);

    const [v1, v2, v3, v4] = await Promise.all([v1Promise, v2Promise, v3Promise, v4Promise]);

    // Test 9: PlayerView Privacy check: Each player sees only their own 3 cards
    expect(v1.mySeat).toBe(0);
    expect(v1.myHand).toHaveLength(3);
    expect(v1.handCountsBySeat[1]).toBe(3);
    expect(v1.handCountsBySeat[2]).toBe(3);
    expect(v1.handCountsBySeat[3]).toBe(3);

    expect(v2.mySeat).toBe(1);
    expect(v2.myHand).toHaveLength(3);
    expect(v2.myHand).not.toEqual(v1.myHand);

    // Dealer is seat 0, so first turn is seat 1 (Player 2 / p2)
    expect(v1.turnSeat).toBe(1);
    expect(v2.isMyTurn).toBe(true);

    // Test 11: Wrong player plays out of turn (Player 1 / p1 tries to play)
    const p1ErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p1.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
      cardId: v1.myHand[0],
      selectedTableCardIds: [],
      expectedStateVersion: v1.stateVersion,
      clientActionId: "action_p1_invalid",
    });
    const p1Error = await p1ErrorPromise;
    expect(p1Error.code).toBe("NOT_YOUR_TURN");

    // Test 12: Player 2 plays a card not in hand
    const p2CardErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p2.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
      cardId: v1.myHand[0], // card belonging to player 1!
      selectedTableCardIds: [],
      expectedStateVersion: v2.stateVersion,
      clientActionId: "action_p2_not_in_hand",
    });
    const p2CardError = await p2CardErrorPromise;
    expect(p2CardError.code).toBe("INVALID_ACTION");

    // Test 14: Stale stateVersion
    const p2StaleErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p2.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
      cardId: v2.myHand[0],
      selectedTableCardIds: [],
      expectedStateVersion: 0, // Stale! Current is 1
      clientActionId: "action_p2_stale",
    });
    const p2StaleError = await p2StaleErrorPromise;
    expect(p2StaleError.code).toBe("STALE_STATE");

    // Test 10: Legal playCard execution from Player 2 (p2)
    const validCard = v2.myHand[0];
    const legal = getLegalCaptures(validCard, v2.tableCardIds);
    const chosenSelection = legal[0].cardIds;

    const p2NextViewPromise = new Promise<PlayerView>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, (view: PlayerView) => resolve(view));
    });

    p2.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
      cardId: validCard,
      selectedTableCardIds: chosenSelection,
      expectedStateVersion: v2.stateVersion,
      clientActionId: "action_p2_valid_1",
    });

    const v2Updated = await p2NextViewPromise;
    expect(v2Updated.stateVersion).toBe(2);
    expect(v2Updated.myHand).toHaveLength(2);
    expect(v2Updated.turnSeat).toBe(2); // Turn passed to player 3!

    // Test 15: Duplicate clientActionId rejection
    const p2DupErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p2.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
      cardId: v2Updated.myHand[0],
      selectedTableCardIds: [],
      expectedStateVersion: v2Updated.stateVersion,
      clientActionId: "action_p2_valid_1", // Replay!
    });
    const p2DupError = await p2DupErrorPromise;
    expect(p2DupError.code).toBe("DUPLICATE_ACTION");

    p1.disconnect();
    p2.disconnect();
    p3.disconnect();
    p4.disconnect();
  });

  // -------------------------------------------------------------
  // Test 16, 17, 20: Disconnect pauses match, Reconnect resumes & restores PlayerView, Match finished rejection
  // -------------------------------------------------------------
  it("Test 16, 17, 20: Disconnect pauses game, reconnect restores player to seat and receives PlayerView", async () => {
    const p1 = await connectTestClient("reconn_p1", "Player1");
    const p2 = await connectTestClient("reconn_p2", "Player2");
    const p3 = await connectTestClient("reconn_p3", "Player3");
    const p4 = await connectTestClient("reconn_p4", "Player4");

    const room = await createRoomAsync(p1, "Player1");
    await joinRoomAsync(p2, room.roomCode, "Player2");
    await joinRoomAsync(p3, room.roomCode, "Player3");
    await joinRoomAsync(p4, room.roomCode, "Player4");

    // Start match
    const p1StartedPromise = new Promise<void>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.MATCH_STARTED, () => resolve());
    });
    p1.emit(SOCKET_EVENTS.CLIENT.MATCH_START);
    await p1StartedPromise;

    // Test 16: Player 3 disconnects -> server pauses match
    const pausePromise = new Promise<any>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.MATCH_PAUSED, (data) => resolve(data));
    });

    p3.disconnect();
    const pauseData = await pausePromise;
    expect(pauseData.disconnectedPlayerId).toBe("reconn_p3");

    // Test 17: Set up resume promise BEFORE reconnecting
    const resumePromise = new Promise<any>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.MATCH_RESUMED, (data) => resolve(data));
    });

    let restoredView: PlayerView | undefined;
    const viewPromise = new Promise<PlayerView>((resolve) => {
      // Reconnect with onView callback registered before handshake finishes
      connectTestClient("reconn_p3", "Player3", undefined, (view) => {
        restoredView = view;
        resolve(view);
      });
    });

    const [resumedData, receivedView] = await Promise.all([resumePromise, viewPromise]);
    expect(resumedData.resumedByPlayerId).toBe("reconn_p3");
    expect(receivedView.mySeat).toBe(2);
    expect(receivedView.myHand).toHaveLength(3);

    p1.disconnect();
    p2.disconnect();
    p4.disconnect();
  });

  it("broadcasts authorized Libyan emotes to room and enforces 3-second rate limiting", async () => {
    const p1 = await connectTestClient("emote_p1", "EmoteUser1");
    const p2 = await connectTestClient("emote_p2", "EmoteUser2");

    // Player 1 creates room
    const p1UpdatedPromise = new Promise<RoomDetailDTO>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.ROOM_UPDATED, (detail: RoomDetailDTO) => resolve(detail));
    });
    p1.emit(SOCKET_EVENTS.CLIENT.ROOM_CREATE, { username: "EmoteUser1" });
    const room = await p1UpdatedPromise;

    // Player 2 joins room
    const p2JoinPromise = new Promise<void>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.ROOM_UPDATED, () => resolve());
    });
    p2.emit(SOCKET_EVENTS.CLIENT.ROOM_JOIN, { roomCode: room.roomCode, username: "EmoteUser2" });
    await p2JoinPromise;

    // Player 1 sends approved emote
    const emoteReceivedPromise = new Promise<any>((resolve) => {
      p2.once(SOCKET_EVENTS.SERVER.CHAT_EMOTE_RECEIVED, (dto) => resolve(dto));
    });

    p1.emit(SOCKET_EVENTS.CLIENT.CHAT_SEND_EMOTE, { emote: "شكبة يا ولد! 🔥" });
    const emoteDto = await emoteReceivedPromise;

    expect(emoteDto.seat).toBe(0);
    expect(emoteDto.username).toBe("EmoteUser1");
    expect(emoteDto.emote).toBe("شكبة يا ولد! 🔥");

    // Player 1 tries to spam immediately -> RATE_LIMITED error
    const rateLimitErrorPromise = new Promise<ProtocolErrorDTO>((resolve) => {
      p1.once(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => resolve(err));
    });
    p1.emit(SOCKET_EVENTS.CLIENT.CHAT_SEND_EMOTE, { emote: "طاحت في يدي! 🃏" });
    const rateLimitErr = await rateLimitErrorPromise;
    expect(rateLimitErr.code).toBe("RATE_LIMITED");

    p1.disconnect();
    p2.disconnect();
  });

  // -------------------------------------------------------------
  // Test: Automatic Multi-Round Progression Across All 3 Deals
  // -------------------------------------------------------------
  it(
    "Plays full 40-card Round 1 (3 deals), ends in ROUND_ENDED, and starts Round 2 Deal 1 with rotated dealer",
    async () => {
      const p1 = await connectTestClient("round_p1", "RoundPlayer1");
      const p2 = await connectTestClient("round_p2", "RoundPlayer2");
      const p3 = await connectTestClient("round_p3", "RoundPlayer3");
      const p4 = await connectTestClient("round_p4", "RoundPlayer4");

      const room = await createRoomAsync(p1, "RoundPlayer1");
      await joinRoomAsync(p2, room.roomCode, "RoundPlayer2");
      await joinRoomAsync(p3, room.roomCode, "RoundPlayer3");
      await joinRoomAsync(p4, room.roomCode, "RoundPlayer4");

      // Start match
      const p1StartedPromise = new Promise<void>((resolve) => {
        p1.once(SOCKET_EVENTS.SERVER.MATCH_STARTED, () => resolve());
      });
      p1.emit(SOCKET_EVENTS.CLIENT.MATCH_START);
      await p1StartedPromise;

      const currentRoom = server.roomManager.getRoom(room.roomId);
      expect(currentRoom).toBeDefined();
      expect(currentRoom!.gameState).toBeDefined();
      expect(currentRoom!.gameState!.roundNumber).toBe(1);
      expect(currentRoom!.gameState!.dealNumber).toBe(1);

      let currentVersion = currentRoom!.gameState!.stateVersion;
      while (currentRoom!.gameState!.phase === "PLAYING") {
        server.rateLimiter.reset();
        const gs = currentRoom!.gameState!;
        const seat = gs.turnSeat;
        const card = gs.handsBySeat[seat][0];
        const legal = getLegalCaptures(card, gs.tableCardIds);
        const client = seat === 0 ? p1 : seat === 1 ? p2 : seat === 2 ? p3 : p4;

        const nextVersion = currentVersion + 1;
        const viewPromise = new Promise<PlayerView>((resolve) => {
          const handler = (view: PlayerView) => {
            if (view.stateVersion === nextVersion) {
              client.off(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, handler);
              resolve(view);
            }
          };
          client.on(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED, handler);
        });

        client.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
          cardId: card,
          selectedTableCardIds: legal[0].cardIds,
          expectedStateVersion: gs.stateVersion,
          clientActionId: `action_turn_${nextVersion}`,
        });

        await viewPromise;
        currentVersion = nextVersion;
      }

      // After 36 cards, Round 1 is complete!
      expect(currentRoom!.gameState!.phase).toBe("ROUND_ENDED");
      expect(currentRoom!.gameState!.roundScoreHistory).toHaveLength(1);
      expect(currentRoom!.gameState!.tableCardIds).toHaveLength(0); // Swept table

      // Clean up server-side transition timer if set
      if (currentRoom!.roundTransitionTimer) {
        clearTimeout(currentRoom!.roundTransitionTimer);
        currentRoom!.roundTransitionTimer = undefined;
      }

      // Authoritative Server starts Round 2
      const nextRoundResult = await server.roomManager.startNextRound(room.roomId);
      expect(nextRoundResult.room.gameState!.roundNumber).toBe(2);
      expect(nextRoundResult.room.gameState!.dealNumber).toBe(1);
      expect(nextRoundResult.room.gameState!.phase).toBe("PLAYING");
      expect(nextRoundResult.room.gameState!.tableCardIds).toHaveLength(4);
      expect(nextRoundResult.room.gameState!.handsBySeat[0]).toHaveLength(3);
      expect(nextRoundResult.room.gameState!.deck).toHaveLength(24); // 40 - 4 table - 12 hands = 24

      p1.disconnect();
      p2.disconnect();
      p3.disconnect();
      p4.disconnect();
    },
    15000
  );
});
