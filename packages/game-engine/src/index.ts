/**
 * @shkeba/game-engine
 *
 * Pure TypeScript deterministic game engine for Libyan Shkeba.
 */

// Types
export * from "./types/card.js";
export * from "./types/state.js";
export * from "./types/events.js";
export * from "./types/errors.js";

// Logic
export * from "./logic/deck.js";
export * from "./logic/team.js";
export * from "./logic/captures.js";
export * from "./logic/deals.js";
export * from "./logic/shkeba.js";
export * from "./logic/scoring.js";
export * from "./logic/dealer.js";
export * from "./logic/invariants.js";

// Engine Core API
export * from "./engine.js";

export const GAME_ENGINE_INFO = {
  name: "shkeba-game-engine",
  version: "1.0.0",
} as const;
