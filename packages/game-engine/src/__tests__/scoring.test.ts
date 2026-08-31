import { describe, it, expect } from "vitest";
import { calculateRoundScore } from "../logic/scoring.js";
import type { CardId } from "../types/card.js";

describe("4. Round Scoring & 4 Basic Conditions", () => {
  it("Test 18: Cards condition awards 1 point for strictly > 20 cards (and 0 on 20-20 tie)", () => {
    // Team 0 has 22 cards, Team 1 has 18 cards
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: Array(11).fill("spati-1") as CardId[],
        1: Array(9).fill("koba-1") as CardId[],
        2: Array(11).fill("syoof-1") as CardId[],
        3: Array(9).fill("spati-2") as CardId[],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.cardsCount).toBe(22);
    expect(outcome.breakdown.team1.cardsCount).toBe(18);
    expect(outcome.breakdown.team0.cardsPoint).toBe(1);
    expect(outcome.breakdown.team1.cardsPoint).toBe(0);
  });

  it("Test 19: Dinari condition awards 1 point for strictly > 5 dinari cards", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-1", "dinari-2", "dinari-3", "dinari-4"],
        1: ["dinari-5", "dinari-6"],
        2: ["dinari-7", "dinari-jack"], // Team 0 total dinari = 6
        3: ["dinari-queen", "dinari-king"], // Team 1 total dinari = 4
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.dinariCount).toBe(6);
    expect(outcome.breakdown.team1.dinariCount).toBe(4);
    expect(outcome.breakdown.team0.dinariPoint).toBe(1);
    expect(outcome.breakdown.team1.dinariPoint).toBe(0);
  });

  it("Test 20: 7 Dinari (السبعة الحية) awards 1 point to the team holding dinari-7", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["spati-1"],
        1: ["dinari-7"], // Team 1 holds dinari-7
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.sevenDinariPoint).toBe(0);
    expect(outcome.breakdown.team1.sevenDinariPoint).toBe(1);
  });

  it("Test 21: Barmeela awards 1 point for 3 Sevens", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-7", "spati-7", "koba-7"], // Team 0 has 3 Sevens
        1: ["syoof-7"], // Team 1 has 1 Seven
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.barmeelaPoint).toBe(1);
    expect(outcome.breakdown.team1.barmeelaPoint).toBe(0);
  });

  it("Test 22: Barmeela alternative condition: 2 Sevens + 3 Sixes awards 1 point", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-7", "spati-7", "dinari-6", "spati-6", "koba-6"], // 2 Sevens + 3 Sixes
        1: ["koba-7", "syoof-7", "syoof-6"], // 2 Sevens + 1 Six
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    expect(outcome.breakdown.team0.barmeelaPoint).toBe(1);
    expect(outcome.breakdown.team1.barmeelaPoint).toBe(0);
  });

  it("Test 23: Ties in Cards (20-20), Dinari (5-5), or Barmeela (2-2 Sevens & 2-2 Sixes) award 0 points to both", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: [
          "dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5", // 5 dinari
          "spati-7", "koba-7", // 2 sevens
          "spati-6", "koba-6", // 2 sixes
          "spati-1", "spati-2", "spati-3", "spati-4", "spati-5",
          "koba-1", "koba-2", "koba-3", "koba-4", "koba-5", "koba-jack", // Total 20 cards
        ],
        1: [
          "dinari-6", "dinari-7", "dinari-jack", "dinari-queen", "dinari-king", // 5 dinari (includes 1 six: dinari-6, and 1 seven: dinari-7)
          "syoof-7", // 2nd seven (total 2 sevens)
          "syoof-6", // 2nd six (total 2 sixes)
          "syoof-1", "syoof-2", "syoof-3", "syoof-4", "syoof-5",
          "syoof-jack", "syoof-queen", "syoof-king", "spati-jack", "spati-queen", "spati-king", "koba-queen", "koba-king", // 13 other cards -> Total 20 cards
        ],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    // Cards tied at 20-20 -> 0 pts
    expect(outcome.breakdown.team0.cardsPoint).toBe(0);
    expect(outcome.breakdown.team1.cardsPoint).toBe(0);

    // Dinari tied at 5-5 -> 0 pts
    expect(outcome.breakdown.team0.dinariPoint).toBe(0);
    expect(outcome.breakdown.team1.dinariPoint).toBe(0);

    // Barmeela tied at 2 sevens and 2 sixes each -> 0 pts
    expect(outcome.breakdown.team0.barmeelaPoint).toBe(0);
    expect(outcome.breakdown.team1.barmeelaPoint).toBe(0);
  });

  it("Test 24: Winning all 4 basic conditions awards exactly 4 points (1 each, no +10 bonus)", () => {
    const outcome = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: [
          // 24 cards (Cards point = 1)
          "dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5", "dinari-6", "dinari-7", // 7 dinari (Dinari point = 1, 7 Dinari = 1)
          "spati-7", "koba-7", // 3 Sevens (Barmeela = 1)
          "spati-1", "spati-2", "spati-3", "spati-4", "spati-5", "spati-6",
          "koba-1", "koba-2", "koba-3", "koba-4", "koba-5", "koba-6",
          "syoof-1", "syoof-2", "syoof-3",
        ],
        1: [
          // 16 cards
          "syoof-7", "dinari-jack", "dinari-queen", "dinari-king",
          "syoof-4", "syoof-5", "syoof-6", "syoof-jack", "syoof-queen", "syoof-king",
          "spati-jack", "spati-queen", "spati-king", "koba-jack", "koba-queen", "koba-king",
        ],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });

    // Team 0 has Cards (1), Dinari (1), 7 Dinari (1), Barmeela (1) -> Total = 4 points
    expect(outcome.breakdown.team0.cardsPoint).toBe(1);
    expect(outcome.breakdown.team0.dinariPoint).toBe(1);
    expect(outcome.breakdown.team0.sevenDinariPoint).toBe(1);
    expect(outcome.breakdown.team0.barmeelaPoint).toBe(1);
    expect(outcome.breakdown.team0.totalRoundPoints).toBe(4);
    expect(outcome.breakdown.team1.totalRoundPoints).toBe(0);
  });
});
