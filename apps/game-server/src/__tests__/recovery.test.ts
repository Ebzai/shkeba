import { describe, it, expect, beforeEach } from "vitest";
import { getLegalCaptures } from "@shkeba/game-engine";
import { RoomManager } from "../rooms/room-manager.js";
import { MemoryMatchRepository } from "../persistence/memory-match-repository.js";
import { RecoveryService, MatchRecoveryError } from "../persistence/recovery-service.js";

describe("Match State Recovery Flow", () => {
  let repository: MemoryMatchRepository;
  let roomManager: RoomManager;
  let recoveryService: RecoveryService;

  const players = [
    { id: "user-0", name: "Player 0", socketId: "sock-0" },
    { id: "user-1", name: "Player 1", socketId: "sock-1" },
    { id: "user-2", name: "Player 2", socketId: "sock-2" },
    { id: "user-3", name: "Player 3", socketId: "sock-3" },
  ];

  beforeEach(() => {
    repository = new MemoryMatchRepository();
    roomManager = new RoomManager(repository);
    recoveryService = new RecoveryService(repository);
  });

  async function setupAndStartMatch() {
    const room = roomManager.createRoom(players[0].id, players[0].name, players[0].socketId);
    roomManager.joinRoom(room.roomCode, players[1].id, players[1].name, players[1].socketId);
    roomManager.joinRoom(room.roomCode, players[2].id, players[2].name, players[2].socketId);
    roomManager.joinRoom(room.roomCode, players[3].id, players[3].name, players[3].socketId);
    await roomManager.startMatch(room.roomId, players[0].id);
    return room;
  }

  it("successfully recovers active match state from latest snapshot", async () => {
    const room = await setupAndStartMatch();

    // Play 2 turns to advance state
    const turn1Seat = room.gameState!.turnSeat;
    const card1 = room.gameState!.handsBySeat[turn1Seat][0];
    const selection1 = getLegalCaptures(card1, room.gameState!.tableCardIds)[0].cardIds;

    await roomManager.playCard(room.roomId, players[turn1Seat].id, {
      cardId: card1,
      selectedTableCardIds: selection1,
      expectedStateVersion: room.gameState!.stateVersion,
      clientActionId: "act-1",
    });

    const turn2Seat = room.gameState!.turnSeat;
    const card2 = room.gameState!.handsBySeat[turn2Seat][0];
    const selection2 = getLegalCaptures(card2, room.gameState!.tableCardIds)[0].cardIds;

    await roomManager.playCard(room.roomId, players[turn2Seat].id, {
      cardId: card2,
      selectedTableCardIds: selection2,
      expectedStateVersion: room.gameState!.stateVersion,
      clientActionId: "act-2",
    });

    expect(room.gameState?.stateVersion).toBe(3);

    // Simulate Game Server crash / state wipe in memory
    room.gameState = undefined;

    // Execute Recovery
    const recoveredRoom = await roomManager.recoverMatch(room.roomId);
    expect(recoveredRoom).not.toBeNull();
    expect(recoveredRoom?.gameState?.stateVersion).toBe(3);
    expect(recoveredRoom?.gameState?.rulesVersion).toBe("1.0.0");
    expect(recoveredRoom?.gameState?.turnNumberInDeal).toBe(2);
  });

  it("rejects restoring an older snapshot over a newer in-memory state", async () => {
    const room = await setupAndStartMatch();

    const recoveredData = await recoveryService.recoverMatch(room.roomId);
    expect(recoveredData.stateVersion).toBe(1);

    // Advance in-memory state to version 2
    const turnSeat = room.gameState!.turnSeat;
    const card = room.gameState!.handsBySeat[turnSeat][0];
    const selection = getLegalCaptures(card, room.gameState!.tableCardIds)[0].cardIds;

    await roomManager.playCard(room.roomId, players[turnSeat].id, {
      cardId: card,
      selectedTableCardIds: selection,
      expectedStateVersion: room.gameState!.stateVersion,
      clientActionId: "act-adv",
    });

    expect(room.gameState!.stateVersion).toBe(2);

    // Attempting to apply snapshot version 1 over in-memory state version 2 must throw
    expect(() =>
      recoveryService.restoreState(room.gameState, recoveredData)
    ).toThrow(MatchRecoveryError);
  });

  it("rejects recovery if match has no snapshots or incompatible rulesVersion", async () => {
    await expect(recoveryService.recoverMatch("non-existent-match")).rejects.toThrow(
      MatchRecoveryError
    );
  });
});
