import { describe, it, expect } from "vitest";
import { calculateRoundScore } from "../logic/scoring.js";
import type { ShkebaEventRecord } from "../types/state.js";

describe("5. Special Dinari Rules (8, 9, 10 Dinari)", () => {
  const dummyShkebas: ShkebaEventRecord[] = [
    { seat: 0, team: 0, cardId: "spati-7", points: 7, dealNumber: 1, turnNumber: 2 },
    { seat: 1, team: 1, cardId: "koba-king", points: 10, dealNumber: 2, turnNumber: 15 },
  ];

  it("Test 25 & 26: 8 Dinari awards 10 points, keeps the team's own points, and cancels opponent's Shkebas and 4 laws points", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: [
          // 8 dinari cards (total 8 cards)
          "dinari-1", "dinari-2", "dinari-3", "dinari-4",
          "dinari-5", "dinari-6", "dinari-7", "dinari-jack",
        ],
        1: [
          "dinari-queen", "dinari-king", // remaining 2 dinari cards
          // Team 1 gets remaining 30 cards including 3 sevens (Barmeela) & > 20 cards (Cards point)
          "spati-1", "spati-2", "spati-3", "spati-4", "spati-5", "spati-6", "spati-7", "spati-jack", "spati-queen", "spati-king",
          "koba-1", "koba-2", "koba-3", "koba-4", "koba-5", "koba-6", "koba-7", "koba-jack", "koba-queen", "koba-king",
          "syoof-1", "syoof-2", "syoof-3", "syoof-4", "syoof-5", "syoof-6", "syoof-7", "syoof-jack", "syoof-queen", "syoof-king",
        ],
        2: [],
        3: [],
      },
      shkebasInRound: dummyShkebas, // 7 pts for team 0, 10 pts for team 1
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.dinariCount).toBe(8);
    expect(outcome.breakdown.team0.dinari8Bonus).toBe(10);
    // Dinari point is 0 because it was replaced by 10
    expect(outcome.breakdown.team0.dinariPoint).toBe(0);
    expect(outcome.breakdown.team0.sevenDinariPoint).toBe(1);

    // Team 0 keeps its Shkeba points (7 pts)
    expect(outcome.breakdown.team0.shkebasPoints).toBe(7);
    // Team 0 total points = 10 (8 dinari bonus) + 1 (7 dinari) + 7 (shkeba) = 18
    expect(outcome.breakdown.team0.totalRoundPoints).toBe(18);

    // Opponent team (Team 1)'s Shkebas AND 4 laws (Cards, Barmeela) are cancelled (0 pts)
    expect(outcome.breakdown.team1.cardsPoint).toBe(0);
    expect(outcome.breakdown.team1.barmeelaPoint).toBe(0);
    expect(outcome.breakdown.team1.shkebasPoints).toBe(0);
    expect(outcome.breakdown.team1.totalRoundPoints).toBe(0);
  });

  it("Test 27: 9 Dinari resets the opponent team's cumulative match score to 0", () => {
    // Current match score: Team 0 has 20, Team 1 has 45
    // In this round, Team 0 captures 9 Dinari
    const outcome = calculateRoundScore({
      roundNumber: 3,
      capturedCardsBySeat: {
        0: [
          "dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5",
          "dinari-6", "dinari-7", "dinari-jack", "dinari-queen", // 9 dinari
        ],
        1: [
          "dinari-king", // 1 dinari
        ],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 20, 1: 45 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.isDinari9Triggered).toBe(true);
    expect(outcome.breakdown.dinari9Team).toBe(0);

    // Team 1's previous match score (45) was reset to 0!
    // Team 0's previous match score (20) + round points
    expect(outcome.updatedMatchScore[1]).toBe(outcome.breakdown.team1.totalRoundPoints);
    expect(outcome.updatedMatchScore[0]).toBe(20 + outcome.breakdown.team0.totalRoundPoints);
  });

  it("Test 28: 10 Dinari triggers an instant Match Win immediately", () => {
    const outcome = calculateRoundScore({
      roundNumber: 2,
      capturedCardsBySeat: {
        0: [
          // All 10 Dinari cards captured by Team 0
          "dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5",
          "dinari-6", "dinari-7", "dinari-jack", "dinari-queen", "dinari-king",
        ],
        1: [],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 10, 1: 50 }, // Even if behind in score
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.isDinari10Triggered).toBe(true);
    expect(outcome.winnerTeam).toBe(0);
    expect(outcome.winReason).toBe("DINARI_10_INSTANT_WIN");
  });
});
