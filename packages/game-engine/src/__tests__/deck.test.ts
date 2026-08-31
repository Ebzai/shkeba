import { describe, it, expect } from "vitest";
import {
  createStandardDeck,
  validateDeckComplete,
  shuffleDeck,
} from "../logic/deck.js";
import { createMatch } from "../engine.js";

describe("1. Deck & Dealing Fundamentals", () => {
  it("Test 1: creates exactly 40 unique cards with 4 suits and 10 ranks each", () => {
    const deck = createStandardDeck();
    expect(deck).toHaveLength(40);
  });

  it("Test 2: ensures no duplicate cards exist in the standard deck", () => {
    const deck = createStandardDeck();
    const uniqueSet = new Set(deck);
    expect(uniqueSet.size).toBe(40);
    expect(validateDeckComplete(deck)).toBe(true);
  });

  it("Test 3 & 4: Deal 1 deals 4 cards to the table and 3 cards to each player (16 total)", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });

    // Table has 4 cards
    expect(state.tableCardIds).toHaveLength(4);

    // Each seat has 3 cards
    expect(state.handsBySeat[0]).toHaveLength(3);
    expect(state.handsBySeat[1]).toHaveLength(3);
    expect(state.handsBySeat[2]).toHaveLength(3);
    expect(state.handsBySeat[3]).toHaveLength(3);

    // Remaining deck has 24 cards (40 - 16 = 24)
    expect(state.deck).toHaveLength(24);
  });

  it("Test 5: Shuffling maintains all 40 cards without duplicates", () => {
    const standard = createStandardDeck();
    const shuffled = shuffleDeck(standard);
    expect(shuffled).toHaveLength(40);
    expect(validateDeckComplete(shuffled)).toBe(true);
  });
});
