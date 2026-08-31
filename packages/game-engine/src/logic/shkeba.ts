import type { CardId } from "../types/card.js";
import { getCardValue } from "../types/card.js";
import type { CaptureType } from "./captures.js";

export interface ShkebaCheckResult {
  readonly isShkeba: boolean;
  readonly points: number;
}

/**
 * Checks if a played move constitutes a Shkeba.
 * Rules:
 * 1. Must be a successful capture (MATCHING or SUM).
 * 2. All cards on the table are cleared (tableCountAfterCapture === 0).
 * 3. Exception: The very last card played in the round (card #40) does NOT count as Shkeba.
 * 4. Value of Shkeba equals the numeric value of the played card (1 to 10).
 */
export function checkShkeba(
  playedCardId: CardId,
  captureType: CaptureType,
  tableCountAfterCapture: number,
  isLastCardOfRound: boolean
): ShkebaCheckResult {
  // If not a capture (drop) or table is not cleared, no Shkeba
  if (captureType === "DROP" || tableCountAfterCapture !== 0) {
    return { isShkeba: false, points: 0 };
  }

  // Last card of the round exception
  if (isLastCardOfRound) {
    return { isShkeba: false, points: 0 };
  }

  const points = getCardValue(playedCardId);
  return {
    isShkeba: true,
    points,
  };
}
