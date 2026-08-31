import { describe, it, expect } from "vitest";
import { createMatch, ENGINE_RULES_VERSION, createStandardDeck } from "./index.js";

describe("Game Engine Public Exports", () => {
  it("exports core engine functions and metadata correctly", () => {
    expect(ENGINE_RULES_VERSION).toBe("1.0.0");
    const deck = createStandardDeck();
    expect(deck).toHaveLength(40);
    const { state } = createMatch();
    expect(state.phase).toBe("PLAYING");
  });
});
