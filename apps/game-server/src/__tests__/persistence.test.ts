import { describe, it, expect, beforeEach } from "vitest";
import { getLegalCaptures } from "@shkeba/game-engine";
import { RoomManager } from "../rooms/room-manager.js";
import { MemoryMatchRepository } from "../persistence/memory-match-repository.js";

describe("Match Snapshot Persistence Flow", () => {
  let repository: MemoryMatchRepository;
  let roomManager: RoomManager;

  const players = [
    { id: "user-p0", name: "Player 0", socketId: "sock-0" },
    { id: "user-p1", name: "Player 1", socketId: "sock-1" },
    { id: "user-p2", name: "Player 2", socketId: "sock-2" },
    { id: "user-p3", name: "Player 3", socketId: "sock-3" },
  ];

  beforeEach(() => {
    repository = new MemoryMatchRepository();
    roomManager = new RoomManager(repository);
  });

  async function setupFourPlayerRoom() {
    const room = roomManager.createRoom(players[0].id, players[0].name, players[0].socketId);
    roomManager.joinRoom(room.roomCode, players[1].id, players[1].name, players[1].socketId);
    roomManager.joinRoom(room.roomCode, players[2].id, players[2].name, players[2].socketId);
    roomManager.joinRoom(room.roomCode, players[3].id, players[3].name, players[3].socketId);
    return room;
  }

  it("persists initial match snapshot (version 1) on startMatch", async () => {
    const room = await setupFourPlayerRoom();
    await roomManager.startMatch(room.roomId, players[0].id);

    const latestSnap = await repository.getLatestSnapshot(room.roomId);
    expect(latestSnap).not.toBeNull();
    expect(latestSnap?.stateVersion).toBe(1);
    expect(latestSnap?.rulesVersion).toBe("1.0.0");
    expect(latestSnap?.phase).toBe("PLAYING");
  });

  it("persists each valid action with incremented stateVersion", async () => {
    const room = await setupFourPlayerRoom();
    await roomManager.startMatch(room.roomId, players[0].id);

    const turnSeat = room.gameState!.turnSeat;
    const turnPlayerId = players[turnSeat].id;
    const cardId = room.gameState!.handsBySeat[turnSeat][0];
    const legalSelection = getLegalCaptures(cardId, room.gameState!.tableCardIds)[0].cardIds;

    const result = await roomManager.playCard(room.roomId, turnPlayerId, {
      cardId,
      selectedTableCardIds: legalSelection,
      expectedStateVersion: room.gameState!.stateVersion,
      clientActionId: "act-1",
    });

    expect(result.room.gameState?.stateVersion).toBe(2);

    const latestSnap = await repository.getLatestSnapshot(room.roomId);
    expect(latestSnap?.stateVersion).toBe(2);
  });

  it("STRICT SAFETY: Persistence failure aborts action and does NOT mutate in-memory state", async () => {
    const room = await setupFourPlayerRoom();
    await roomManager.startMatch(room.roomId, players[0].id);

    const initialVersion = room.gameState!.stateVersion;
    const turnSeat = room.gameState!.turnSeat;
    const turnPlayerId = players[turnSeat].id;
    const cardId = room.gameState!.handsBySeat[turnSeat][0];
    const legalSelection = getLegalCaptures(cardId, room.gameState!.tableCardIds)[0].cardIds;

    // Simulate database write failure
    repository.simulateFailureOnNextSave(true);

    await expect(
      roomManager.playCard(room.roomId, turnPlayerId, {
        cardId,
        selectedTableCardIds: legalSelection,
        expectedStateVersion: initialVersion,
        clientActionId: "act-failed",
      })
    ).rejects.toThrow("PERSISTENCE_FAILURE");

    // In-memory state remains untouched at initial version
    expect(room.gameState?.stateVersion).toBe(initialVersion);
    expect(room.processedActionIds.has("act-failed")).toBe(false);

    // Database still has initial version snapshot
    const snap = await repository.getLatestSnapshot(room.roomId);
    expect(snap?.stateVersion).toBe(initialVersion);
  });

  it("rejects duplicate actions (replay protection)", async () => {
    const room = await setupFourPlayerRoom();
    await roomManager.startMatch(room.roomId, players[0].id);

    const turnSeat = room.gameState!.turnSeat;
    const turnPlayerId = players[turnSeat].id;
    const cardId = room.gameState!.handsBySeat[turnSeat][0];
    const legalSelection = getLegalCaptures(cardId, room.gameState!.tableCardIds)[0].cardIds;

    await roomManager.playCard(room.roomId, turnPlayerId, {
      cardId,
      selectedTableCardIds: legalSelection,
      expectedStateVersion: room.gameState!.stateVersion,
      clientActionId: "act-unique",
    });

    await expect(
      roomManager.playCard(room.roomId, turnPlayerId, {
        cardId,
        selectedTableCardIds: legalSelection,
        expectedStateVersion: room.gameState!.stateVersion,
        clientActionId: "act-unique",
      })
    ).rejects.toThrow("DUPLICATE_ACTION");
  });
});
