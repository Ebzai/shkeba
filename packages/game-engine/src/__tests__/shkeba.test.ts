import { describe, it, expect } from "vitest";
import { checkShkeba } from "../logic/shkeba.js";

describe("3. Shkeba Logic & Rules", () => {
  it("Test 14: Shkeba gives points equal to the played card value when clearing the table", () => {
    // 7 clears table
    const result7 = checkShkeba("dinari-7", "MATCHING", 0, false);
    expect(result7.isShkeba).toBe(true);
    expect(result7.points).toBe(7);

    // King (10) clears table
    const resultKing = checkShkeba("koba-king", "SUM", 0, false);
    expect(resultKing.isShkeba).toBe(true);
    expect(resultKing.points).toBe(10);

    // 1 clears table
    const result1 = checkShkeba("spati-1", "MATCHING", 0, false);
    expect(result1.isShkeba).toBe(true);
    expect(result1.points).toBe(1);

    // If table not cleared (1 card remaining), no Shkeba
    const resultNotCleared = checkShkeba("dinari-7", "MATCHING", 1, false);
    expect(resultNotCleared.isShkeba).toBe(false);
    expect(resultNotCleared.points).toBe(0);
  });

  it("Test 15: Last card of the round (#40) does NOT count as Shkeba even if it clears the table", () => {
    // 40th card of the round (isLastCardOfRound = true)
    const result = checkShkeba("dinari-7", "MATCHING", 0, true);
    expect(result.isShkeba).toBe(false);
    expect(result.points).toBe(0);
  });
});
