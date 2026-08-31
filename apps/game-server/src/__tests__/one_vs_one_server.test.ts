import { describe, it, expect, beforeEach } from "vitest";
import { RoomManager } from "../rooms/room-manager.js";
import { MemoryMatchRepository } from "../persistence/memory-match-repository.js";
import { serializeGameState, deserializeGameState } from "../persistence/serializer.js";
import { createMatch } from "@shkeba/game-engine";

describe("1v1 Game Server & Room Lifecycle Tests", () => {
  let repository: MemoryMatchRepository;
  let roomManager: RoomManager;

  beforeEach(() => {
    repository = new MemoryMatchRepository();
    roomManager = new RoomManager(repository);
  });

  it("creates a 1v1 room with max 2 players", () => {
    const room = roomManager.createRoom("user_1", "HostPlayer", "socket_1", undefined, "1v1");
    expect(room.gameMode).toBe("1v1");
    expect(room.status).toBe("lobby");
    expect(room.players.size).toBe(1);

    const dto = roomManager.getRoomDetailDTO(room.roomId, "user_1");
    expect(dto?.gameMode).toBe("1v1");
    expect(dto?.maxPlayers).toBe(2);
    expect(dto?.requiredPlayersForMatch).toBe(2);
  });

  it("allows 2nd player to join 1v1 room and rejects 3rd player with ROOM_FULL", () => {
    const room = roomManager.createRoom("user_1", "HostPlayer", "socket_1", undefined, "1v1");

    // 2nd player joins
    const joinedRoom = roomManager.joinRoom(room.roomCode, "user_2", "Player2", "socket_2");
    expect(joinedRoom.players.size).toBe(2);
    expect(joinedRoom.seats[0]).toBe("user_1");
    expect(joinedRoom.seats[1]).toBe("user_2");
    expect(joinedRoom.seats[2]).toBeNull();
    expect(joinedRoom.seats[3]).toBeNull();

    // 3rd player attempts to join -> must throw ROOM_FULL
    expect(() => {
      roomManager.joinRoom(room.roomCode, "user_3", "Player3", "socket_3");
    }).toThrow("ROOM_FULL");
  });

  it("starts a 1v1 match with exactly 2 players", async () => {
    const room = roomManager.createRoom("user_1", "HostPlayer", "socket_1", undefined, "1v1");
    roomManager.joinRoom(room.roomCode, "user_2", "Player2", "socket_2");

    const startResult = await roomManager.startMatch(room.roomId, "user_1");
    expect(startResult.room.status).toBe("in_match");
    expect(startResult.room.gameState?.gameMode).toBe("1v1");
    expect(startResult.room.gameState?.dealNumber).toBe(1);
    expect(startResult.room.gameState?.handsBySeat[0].length).toBe(3);
    expect(startResult.room.gameState?.handsBySeat[1].length).toBe(3);
    expect(startResult.room.gameState?.handsBySeat[2].length).toBe(0);
    expect(startResult.room.gameState?.handsBySeat[3].length).toBe(0);

    // Verify snapshot persisted to repository
    const latestSnapshot = await repository.getLatestSnapshot(room.roomId);
    expect(latestSnapshot).not.toBeNull();
    expect(latestSnapshot?.state.gameMode).toBe("1v1");
    expect(latestSnapshot?.state.nineDinariCountByTeam).toEqual({ 0: 0, 1: 0 });
  });

  it("serializes and deserializes 1v1 state and nineDinariCount accurately", () => {
    const match = createMatch({ gameMode: "1v1", initialDealerSeat: 0 });
    const serialized = serializeGameState(match.state);

    expect(serialized.gameMode).toBe("1v1");
    expect(serialized.nineDinariCountByTeam).toEqual({ 0: 0, 1: 0 });

    const restored = deserializeGameState(serialized);
    expect(restored.gameMode).toBe("1v1");
    expect(restored.nineDinariCountByTeam).toEqual({ 0: 0, 1: 0 });
    expect(restored.dealNumber).toBe(1);
  });

  it("preserves backwards compatibility when deserializing legacy snapshot without gameMode/nineDinariCount", () => {
    const match2v2 = createMatch({ gameMode: "2v2", initialDealerSeat: 0 });
    const serialized = serializeGameState(match2v2.state) as any;

    // Simulate legacy snapshot lacking new fields
    delete serialized.gameMode;
    delete serialized.nineDinariCountByTeam;

    const restored = deserializeGameState(serialized);
    expect(restored.gameMode).toBe("2v2");
    expect(restored.nineDinariCountByTeam).toEqual({ 0: 0, 1: 0 });
  });
});
