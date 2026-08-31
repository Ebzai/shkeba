import type { GameState } from "../types/state.js";
import { createStandardDeck } from "./deck.js";

export interface InvariantViolation {
  readonly invariant: string;
  readonly message: string;
}

/**
 * Validates that all game invariants hold true for the current state.
 * Returns an array of violations (empty array if valid).
 */
export function validateStateInvariants(state: GameState): InvariantViolation[] {
  const violations: InvariantViolation[] = [];

  // 1. Gather all cards across all zones in the current round
  const allCardsInState = [
    ...state.deck,
    ...state.handsBySeat[0],
    ...state.handsBySeat[1],
    ...state.handsBySeat[2],
    ...state.handsBySeat[3],
    ...state.tableCardIds,
    ...state.capturedCardIdsBySeat[0],
    ...state.capturedCardIdsBySeat[1],
    ...state.capturedCardIdsBySeat[2],
    ...state.capturedCardIdsBySeat[3],
  ];

  // Invariant 1: Total cards must be exactly 40 (or 0 before first deal if uninitialized)
  if (allCardsInState.length !== 40) {
    violations.push({
      invariant: "TOTAL_CARD_COUNT_40",
      message: `Total cards in state zones is ${allCardsInState.length}, expected 40.`,
    });
  }

  // Invariant 2: No duplicates across all zones
  const uniqueCardSet = new Set(allCardsInState);
  if (uniqueCardSet.size !== allCardsInState.length) {
    violations.push({
      invariant: "NO_DUPLICATE_CARDS",
      message: `Found duplicate cards in state. Unique count: ${uniqueCardSet.size}, total: ${allCardsInState.length}.`,
    });
  }

  // Invariant 3: Cards must match standard 40-card deck
  const standardDeck = createStandardDeck();
  for (const card of standardDeck) {
    if (!uniqueCardSet.has(card)) {
      violations.push({
        invariant: "STANDARD_DECK_MEMBERSHIP",
        message: `Card ${card} from standard deck is missing from state zones.`,
      });
      break;
    }
  }

  // Invariant 4: Turn seat validation based on game mode
  const validSeats = state.gameMode === "1v1" ? [0, 1] : [0, 1, 2, 3];
  if (!validSeats.includes(state.turnSeat)) {
    violations.push({
      invariant: "VALID_TURN_SEAT",
      message: `Turn seat ${state.turnSeat} is invalid for mode ${state.gameMode}.`,
    });
  }

  // Invariant 5: Dealer seat validation based on game mode
  if (!validSeats.includes(state.dealerSeat)) {
    violations.push({
      invariant: "VALID_DEALER_SEAT",
      message: `Dealer seat ${state.dealerSeat} is invalid for mode ${state.gameMode}.`,
    });
  }

  // Invariant 5b: In 1v1 mode, seats 2 and 3 must have empty hands and captured piles
  if (state.gameMode === "1v1") {
    if (state.handsBySeat[2].length > 0 || state.handsBySeat[3].length > 0) {
      violations.push({
        invariant: "INACTIVE_SEATS_EMPTY_HANDS",
        message: `Seats 2 and 3 must have empty hands in 1v1 mode.`,
      });
    }
    if (
      state.capturedCardIdsBySeat[2].length > 0 ||
      state.capturedCardIdsBySeat[3].length > 0
    ) {
      violations.push({
        invariant: "INACTIVE_SEATS_EMPTY_CAPTURED",
        message: `Seats 2 and 3 must have empty captured piles in 1v1 mode.`,
      });
    }
  }

  // Invariant 5c: Safira count non-negative
  if (
    state.nineDinariCountByTeam &&
    (state.nineDinariCountByTeam[0] < 0 ||
      state.nineDinariCountByTeam[1] < 0 ||
      !Number.isInteger(state.nineDinariCountByTeam[0]) ||
      !Number.isInteger(state.nineDinariCountByTeam[1]))
  ) {
    violations.push({
      invariant: "VALID_NINE_DINARI_COUNT",
      message: `nineDinariCountByTeam must contain non-negative integers.`,
    });
  }

  // Invariant 6: Target score is positive and >= 61
  if (state.targetScore < 61) {
    violations.push({
      invariant: "VALID_TARGET_SCORE",
      message: `Target score ${state.targetScore} is less than 61.`,
    });
  }

  // Invariant 7: State version is non-negative
  if (state.stateVersion < 0) {
    violations.push({
      invariant: "VALID_STATE_VERSION",
      message: `State version ${state.stateVersion} is negative.`,
    });
  }

  return violations;
}

/**
 * Asserts that all invariants hold true; throws an error if any violation exists.
 */
export function assertStateInvariants(state: GameState): void {
  const violations = validateStateInvariants(state);
  if (violations.length > 0) {
    throw new Error(
      `Game Invariant Violation(s): ${violations.map((v) => `[${v.invariant}] ${v.message}`).join(", ")}`
    );
  }
}
