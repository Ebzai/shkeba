import { describe, it, expect } from "vitest";
import { calculateRoundScore } from "../logic/scoring.js";

describe("Two Safira (9♦) Rule Tests", () => {
  it("increments nineDinariCount to 1 when a team captures dinari-queen (9♦) in a round", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-queen", "dinari-1", "spati-2"],
        1: ["dinari-7", "koba-3"],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
      currentNineDinariCount: { 0: 0, 1: 0 },
    });

    expect(outcome.breakdown.team0.hasDinari9Card).toBe(true);
    expect(outcome.breakdown.team1.hasDinari9Card).toBe(false);
    expect(outcome.updatedNineDinariCount).toEqual({ 0: 1, 1: 0 });
    expect(outcome.winnerTeam).toBeNull();
  });

  it("immediately ends match with TWO_SAFIRA_INSTANT_WIN when same team reaches nineDinariCount === 2", () => {
    // Team 0 already has 1 Safira from a previous round
    const outcome = calculateRoundScore({
      roundNumber: 2,
      capturedCardsBySeat: {
        0: ["dinari-queen", "spati-5"],
        1: ["koba-5"],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 10, 1: 30 }, // Team 0 is behind in points
      currentTargetScore: 61,
      currentNineDinariCount: { 0: 1, 1: 0 },
    });

    expect(outcome.updatedNineDinariCount).toEqual({ 0: 2, 1: 0 });
    expect(outcome.breakdown.isTwoSafiraTriggered).toBe(true);
    expect(outcome.breakdown.twoSafiraTeam).toBe(0);
    expect(outcome.winnerTeam).toBe(0);
    expect(outcome.winReason).toBe("TWO_SAFIRA_INSTANT_WIN");
  });

  it("does NOT trigger Two Safira win when Team 0 and Team 1 each have 1 Safira", () => {
    // Team 0 had 1 Safira, but Team 1 captures dinari-queen in this round
    const outcome = calculateRoundScore({
      roundNumber: 2,
      capturedCardsBySeat: {
        0: ["dinari-1", "spati-5"],
        1: ["dinari-queen", "koba-5"],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 15, 1: 15 },
      currentTargetScore: 61,
      currentNineDinariCount: { 0: 1, 1: 0 },
    });

    expect(outcome.updatedNineDinariCount).toEqual({ 0: 1, 1: 1 });
    expect(outcome.breakdown.isTwoSafiraTriggered).toBe(false);
    expect(outcome.winnerTeam).toBeNull();
  });

  it("preserves the existing 9 Dinari suit count sweep rule alongside Two Safira", () => {
    // Team 1 captures 9 cards of Dinari (including dinari-queen)
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-king"],
        1: [
          "dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5",
          "dinari-6", "dinari-7", "dinari-jack", "dinari-queen", // 9 dinari suit cards
        ],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 35, 1: 20 },
      currentTargetScore: 61,
      currentNineDinariCount: { 0: 0, 1: 0 },
    });

    // 1. Existing 9 Dinari suit rule resets opponent (Team 0) match score to 0
    expect(outcome.breakdown.isDinari9Triggered).toBe(true);
    expect(outcome.breakdown.dinari9Team).toBe(1);
    expect(outcome.updatedMatchScore[0]).toBe(0); // reset to 0!

    // 2. Team 1 gets 1 Safira recorded
    expect(outcome.updatedNineDinariCount).toEqual({ 0: 0, 1: 1 });
    expect(outcome.winnerTeam).toBeNull(); // not 2 yet
  });
});
