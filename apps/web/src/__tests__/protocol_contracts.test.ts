import { describe, it, expect } from "vitest";
import {
  SOCKET_EVENTS,
  CreateRoomPayloadSchema,
  JoinRoomPayloadSchema,
  PlayCardPayloadSchema,
} from "@shkeba/protocol";
import { ERROR_MESSAGES_AR, LIBYAN_RULES_SUMMARY } from "../lib/constants";

describe("Web App Protocol and Contract Adherence", () => {
  it("has matching socket events for all client actions", () => {
    expect(SOCKET_EVENTS.CLIENT.ROOM_CREATE).toBe("room:create");
    expect(SOCKET_EVENTS.CLIENT.ROOM_JOIN).toBe("room:join");
    expect(SOCKET_EVENTS.CLIENT.ROOM_LEAVE).toBe("room:leave");
    expect(SOCKET_EVENTS.CLIENT.MATCH_START).toBe("match:start");
    expect(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD).toBe("game:play_card");
  });

  it("has matching socket events for all server notifications", () => {
    expect(SOCKET_EVENTS.SERVER.ROOM_UPDATED).toBe("room:updated");
    expect(SOCKET_EVENTS.SERVER.MATCH_STARTED).toBe("match:started");
    expect(SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED).toBe("game:view_updated");
    expect(SOCKET_EVENTS.SERVER.GAME_EVENTS).toBe("game:events");
    expect(SOCKET_EVENTS.SERVER.GAME_ERROR).toBe("game:error");
    expect(SOCKET_EVENTS.SERVER.MATCH_PAUSED).toBe("match:paused");
    expect(SOCKET_EVENTS.SERVER.MATCH_RESUMED).toBe("match:resumed");
    expect(SOCKET_EVENTS.SERVER.MATCH_ABANDONED).toBe("match:abandoned");
  });

  it("validates JoinRoom payload schema correctly", () => {
    const valid = JoinRoomPayloadSchema.safeParse({
      roomCode: "abc123",
      username: "طه",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.roomCode).toBe("ABC123");
    }

    const invalid = JoinRoomPayloadSchema.safeParse({
      roomCode: "a",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates PlayCard payload schema with action idempotency fields", () => {
    const valid = PlayCardPayloadSchema.safeParse({
      cardId: "dinari-7",
      selectedTableCardIds: ["dinari-3", "spati-4"],
      expectedStateVersion: 3,
      clientActionId: "action-123",
    });
    expect(valid.success).toBe(true);
  });

  it("maps all protocol error codes to user-friendly Arabic explanations", () => {
    expect(ERROR_MESSAGES_AR.NOT_YOUR_TURN).toContain("دورك");
    expect(ERROR_MESSAGES_AR.ROOM_FULL).toContain("ممتلئة");
    expect(ERROR_MESSAGES_AR.ROOM_NOT_FOUND).toContain("غير موجود");
    expect(ERROR_MESSAGES_AR.RATE_LIMITED).toContain("التمهل");
    expect(ERROR_MESSAGES_AR.MATCH_PAUSED).toContain("متوقفة مؤقتاً");
  });

  it("contains complete Libyan Shkeba rule summary sections", () => {
    expect(LIBYAN_RULES_SUMMARY.length).toBeGreaterThanOrEqual(5);
    const hasShkebaRule = LIBYAN_RULES_SUMMARY.some((r) =>
      r.title.includes("الشكبة")
    );
    const hasSevenDinariRule = LIBYAN_RULES_SUMMARY.some((r) =>
      r.title.includes("السبعة الحية")
    );
    expect(hasShkebaRule).toBe(true);
    expect(hasSevenDinariRule).toBe(true);
  });
});
