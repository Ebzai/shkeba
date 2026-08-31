export type GameErrorCode =
  | "NOT_YOUR_TURN"
  | "CARD_NOT_IN_HAND"
  | "INVALID_CAPTURE"
  | "MATCHING_CAPTURE_REQUIRED"
  | "INVALID_SUM"
  | "CARD_NOT_ON_TABLE"
  | "INVALID_STATE_VERSION"
  | "MATCH_FINISHED"
  | "ROUND_NOT_IN_PLAY"
  | "INVALID_ACTION"
  | "INVALID_DEAL_STATE";

export class GameEngineError extends Error {
  public readonly code: GameErrorCode;
  public readonly details?: unknown;

  constructor(code: GameErrorCode, message: string, details?: unknown) {
    super(`[${code}] ${message}`);
    this.name = "GameEngineError";
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, GameEngineError.prototype);
  }
}
