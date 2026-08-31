/**
 * Standard Protocol Error Codes
 */

export const PROTOCOL_ERROR_CODES = [
  "UNAUTHORIZED",
  "INVALID_TOKEN",
  "ROOM_NOT_FOUND",
  "ROOM_FULL",
  "NOT_IN_ROOM",
  "ALREADY_IN_ROOM",
  "NOT_ROOM_HOST",
  "NOT_ENOUGH_PLAYERS",
  "MATCH_ALREADY_STARTED",
  "MATCH_NOT_STARTED",
  "MATCH_PAUSED",
  "MATCH_FINISHED",
  "NOT_YOUR_TURN",
  "INVALID_ACTION",
  "INVALID_PAYLOAD",
  "STALE_STATE",
  "DUPLICATE_ACTION",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
] as const;

export type ProtocolErrorCode = (typeof PROTOCOL_ERROR_CODES)[number];

export interface ProtocolErrorDTO {
  readonly code: ProtocolErrorCode;
  readonly message: string;
  readonly details?: unknown;
  readonly timestamp: string;
}
