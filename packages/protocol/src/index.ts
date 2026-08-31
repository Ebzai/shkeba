/**
 * @shkeba/protocol
 *
 * Shared event contracts, DTOs, Zod runtime schemas, and error codes.
 */

// Event Names
export * from "./types/events.js";

// Error Codes and DTOs
export * from "./types/errors.js";

// Room & Lobby DTOs
export * from "./types/room.js";

// Zod Schemas & Inferred Types
export * from "./schemas/auth.js";
export * from "./schemas/room.js";
export * from "./schemas/game.js";
export * from "./schemas/chat.js";

export const PROTOCOL_VERSION = "1.0.0";

export const PROTOCOL_METADATA = {
  version: PROTOCOL_VERSION,
  protocolName: "shkeba-protocol",
} as const;
