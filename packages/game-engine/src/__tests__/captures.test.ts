import { describe, it, expect } from "vitest";
import {
  getLegalCaptures,
  validateCaptureSelection,
} from "../logic/captures.js";
import { GameEngineError } from "../types/errors.js";

describe("2. Capture Priority & Logic", () => {
  it("Test 9 & 10: Matching priority with duplicate matching cards on table", () => {
    // Table has spati-3, koba-3, and dinari-2. Player plays dinari-3.
    const tableCards = ["spati-3", "koba-3", "dinari-2"] as const;
    const playedCard = "dinari-3" as const;

    const legal = getLegalCaptures(playedCard, tableCards);

    // Must return matching options only, each containing exactly 1 card
    expect(legal).toHaveLength(2);
    expect(legal[0]).toEqual({ type: "MATCHING", cardIds: ["spati-3"] });
    expect(legal[1]).toEqual({ type: "MATCHING", cardIds: ["koba-3"] });

    // Selecting one matching card succeeds
    const valid1 = validateCaptureSelection(playedCard, ["spati-3"], tableCards);
    expect(valid1.type).toBe("MATCHING");
    expect(valid1.capturedCardIds).toEqual(["spati-3"]);

    // Attempting to select both 3s at once is rejected
    expect(() =>
      validateCaptureSelection(playedCard, ["spati-3", "koba-3"], tableCards)
    ).toThrow(GameEngineError);

    // Attempting to drop card when matching exists is rejected
    expect(() =>
      validateCaptureSelection(playedCard, [], tableCards)
    ).toThrowError(/matching card exists/i);
  });

  it("Test 11: Forbids sum capture (3+2 or 2+1) if a matching card (3) exists", () => {
    // Table: dinari-3, spati-2, koba-1. Played: syoof-3.
    const tableCards = ["dinari-3", "spati-2", "koba-1"] as const;
    const playedCard = "syoof-3" as const;

    // Player attempts to capture 2 + 1 instead of matching 3
    expect(() =>
      validateCaptureSelection(playedCard, ["spati-2", "koba-1"], tableCards)
    ).toThrowError(/MATCHING_CAPTURE_REQUIRED/i);
  });

  it("Test 12: Legal sum capture when NO matching card exists", () => {
    // Table: dinari-4, spati-3, koba-5, syoof-2. Played: dinari-7 (no 7 on table).
    const tableCards = ["dinari-4", "spati-3", "koba-5", "syoof-2"] as const;
    const playedCard = "dinari-7" as const;

    const legal = getLegalCaptures(playedCard, tableCards);

    // Possible sum combinations for 7: [4, 3] and [5, 2]
    expect(legal).toHaveLength(2);
    expect(legal).toEqual(
      expect.arrayContaining([
        { type: "SUM", cardIds: ["dinari-4", "spati-3"] },
        { type: "SUM", cardIds: ["koba-5", "syoof-2"] },
      ])
    );

    // Selecting [4, 3] is valid
    const valid = validateCaptureSelection(
      playedCard,
      ["dinari-4", "spati-3"],
      tableCards
    );
    expect(valid.type).toBe("SUM");
    expect(valid.capturedCardIds).toEqual(["dinari-4", "spati-3"]);
  });

  it("Test 13: Rejects invalid sum combination", () => {
    // Table: dinari-4, spati-2. Played: dinari-7.
    const tableCards = ["dinari-4", "spati-2"] as const;
    const playedCard = "dinari-7" as const;

    // Selected cards sum to 6, not 7
    expect(() =>
      validateCaptureSelection(playedCard, ["dinari-4", "spati-2"], tableCards)
    ).toThrow(GameEngineError);
  });

  it("Test 35: Rejects selecting a card that is not on the table", () => {
    const tableCards = ["dinari-4", "spati-3"] as const;
    const playedCard = "dinari-7" as const;

    expect(() =>
      validateCaptureSelection(
        playedCard,
        ["dinari-4", "koba-3"], // koba-3 is not on table
        tableCards
      )
    ).toThrowError(/CARD_NOT_ON_TABLE/i);
  });
});
