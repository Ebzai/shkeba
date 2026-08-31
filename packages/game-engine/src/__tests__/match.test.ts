import { describe, it, expect } from "vitest";
import { calculateRoundScore } from "../logic/scoring.js";
import { determineNextDealer } from "../logic/dealer.js";

describe("6. Match Target, Extensions & Dealer Rotation", () => {
  it("Test 29: Single team reaching target 61 wins the match", () => {
    // Current score: 55 vs 40. Team 0 scores 10 points in round -> 65 vs 40
    const outcome = calculateRoundScore({
      roundNumber: 5,
      capturedCardsBySeat: {
        0: ["dinari-7"], // 7 dinari point = 1
        1: [],
        2: [],
        3: [],
      },
      shkebasInRound: [
        { seat: 0, team: 0, cardId: "koba-king", points: 10, dealNumber: 1, turnNumber: 5 },
      ],
      currentMatchScore: { 0: 55, 1: 40 },
      currentTargetScore: 61,
    });

    // Team 0 reaches 66 (>= 61), Team 1 has 40 (< 61)
    expect(outcome.updatedMatchScore[0]).toBe(66);
    expect(outcome.winnerTeam).toBe(0);
    expect(outcome.winReason).toBe("TARGET_REACHED");
    expect(outcome.isTargetExtended).toBe(false);
  });

  it("Test 30: Target extension to 71 when both teams reach >= 61 in the same round", () => {
    // Current score: 55 vs 58. Team 0 scores 10 points (-> 65), Team 1 scores 8 points (-> 66)
    const outcome = calculateRoundScore({
      roundNumber: 6,
      capturedCardsBySeat: {
        0: ["dinari-7"], // 1 pt
        1: [],
        2: [],
        3: [],
      },
      shkebasInRound: [
        { seat: 0, team: 0, cardId: "spati-queen", points: 9, dealNumber: 1, turnNumber: 4 },
        { seat: 1, team: 1, cardId: "koba-jack", points: 8, dealNumber: 2, turnNumber: 16 },
      ],
      currentMatchScore: { 0: 55, 1: 58 },
      currentTargetScore: 61,
    });

    expect(outcome.updatedMatchScore[0]).toBe(65);
    expect(outcome.updatedMatchScore[1]).toBe(66);
    // Both reached >= 61 -> Target extended to 71!
    expect(outcome.isTargetExtended).toBe(true);
    expect(outcome.newTargetScore).toBe(71);
    expect(outcome.winnerTeam).toBeNull();
  });

  it("Test 31: Target extension continues to 81 if both reach >= 71", () => {
    const outcome = calculateRoundScore({
      roundNumber: 7,
      capturedCardsBySeat: {
        0: ["dinari-7"],
        1: [],
        2: [],
        3: [],
      },
      shkebasInRound: [
        { seat: 0, team: 0, cardId: "spati-7", points: 7, dealNumber: 1, turnNumber: 4 },
        { seat: 1, team: 1, cardId: "koba-7", points: 7, dealNumber: 2, turnNumber: 16 },
      ],
      currentMatchScore: { 0: 68, 1: 67 },
      currentTargetScore: 71,
    });

    expect(outcome.updatedMatchScore[0]).toBe(76);
    expect(outcome.updatedMatchScore[1]).toBe(74);
    // Both reached >= 71 -> Target extended to 81!
    expect(outcome.isTargetExtended).toBe(true);
    expect(outcome.newTargetScore).toBe(81);
    expect(outcome.winnerTeam).toBeNull();
  });

  it("Test 32: Dealer rotation gives deal to the losing team, or rotates clockwise on tie", () => {
    // Scenario A: Seat 0 was dealer (Team 0). Team 1 lost (scored 2 vs 10).
    // Deal moves to losing team (Team 1) in clockwise order -> Seat 1
    const nextDealerA = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 10,
      team1RoundPoints: 2,
    });
    expect(nextDealerA).toBe(1);

    // Scenario B: Seat 1 was dealer (Team 1). Team 1 lost again (scored 3 vs 8).
    // Deal stays with losing team (Team 1), but alternates to teammate -> Seat 3
    const nextDealerB = determineNextDealer({
      currentDealerSeat: 1,
      team0RoundPoints: 8,
      team1RoundPoints: 3,
    });
    expect(nextDealerB).toBe(3);

    // Scenario C: Tie in round score (5 vs 5). Dealer rotates clockwise: (0 + 1) % 4 -> Seat 1
    const nextDealerC = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 5,
      team1RoundPoints: 5,
    });
    expect(nextDealerC).toBe(1);
  });
});
