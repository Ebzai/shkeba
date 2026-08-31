import { describe, it, expect } from "vitest";
import { getRelativeSeatNameAr, getDealNameAr } from "../lib/formatters";
import type { PlayerView, Seat } from "@shkeba/game-engine";

describe("1v1 Mode and Two Safira Web Layer Tests", () => {
  it("computes 1v1 relative seating correctly", () => {
    // Player at Seat 0 sees Seat 1 as Opponent
    expect(getRelativeSeatNameAr(0, 0, "1v1")).toBe("أنت");
    expect(getRelativeSeatNameAr(1, 0, "1v1")).toBe("الخصم");

    // Player at Seat 1 sees Seat 0 as Opponent
    expect(getRelativeSeatNameAr(1, 1, "1v1")).toBe("أنت");
    expect(getRelativeSeatNameAr(0, 1, "1v1")).toBe("الخصم");
  });

  it("formats deals 1 through 6 accurately for 1v1 matches", () => {
    expect(getDealNameAr(1, 6)).toBe("التوزيعة 1 من 6");
    expect(getDealNameAr(2, 6)).toBe("التوزيعة 2 من 6");
    expect(getDealNameAr(3, 6)).toBe("التوزيعة 3 من 6");
    expect(getDealNameAr(4, 6)).toBe("التوزيعة 4 من 6");
    expect(getDealNameAr(5, 6)).toBe("التوزيعة 5 من 6");
    expect(getDealNameAr(6, 6)).toBe("التوزيعة 6 من 6 (الأخيرة)");
  });

  it("handles 1v1 PlayerView structure with nineDinariCountByTeam", () => {
    const dummyView1v1: PlayerView = {
      matchId: "match_1v1_test",
      gameMode: "1v1",
      rulesVersion: "1.0.0",
      stateVersion: 1,
      mySeat: 0,
      myTeam: 0,
      phase: "PLAYING",
      targetScore: 61,
      roundNumber: 1,
      dealNumber: 1,
      dealerSeat: 0,
      turnSeat: 1,
      isMyTurn: false,
      lastSuccessfulCaptureSeat: null,
      myHand: ["dinari-1", "spati-2", "koba-3"],
      handCountsBySeat: { 0: 3, 1: 3, 2: 0, 3: 0 },
      tableCardIds: ["spati-7", "spati-jack", "spati-queen", "spati-king"],
      capturedCountsBySeat: { 0: 0, 1: 0, 2: 0, 3: 0 },
      deckCount: 30,
      shkebasInCurrentRound: [],
      matchScoreByTeam: { 0: 0, 1: 0 },
      nineDinariCountByTeam: { 0: 1, 1: 0 },
      winnerTeam: null,
    };

    expect(dummyView1v1.gameMode).toBe("1v1");
    expect(dummyView1v1.nineDinariCountByTeam?.[0]).toBe(1);
    expect(dummyView1v1.nineDinariCountByTeam?.[1]).toBe(0);
    expect(dummyView1v1.handCountsBySeat[2]).toBe(0);
    expect(dummyView1v1.handCountsBySeat[3]).toBe(0);
  });
});
