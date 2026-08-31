import type { CardId } from "../types/card.js";
import type { Seat, GameMode } from "../types/state.js";
import { getNextSeat } from "./team.js";

export interface DealResult {
  readonly remainingDeck: readonly CardId[];
  readonly tableCardIds: readonly CardId[];
  readonly handsBySeat: {
    readonly 0: readonly CardId[];
    readonly 1: readonly CardId[];
    readonly 2: readonly CardId[];
    readonly 3: readonly CardId[];
  };
}

/**
 * Performs a deal from the remaining deck.
 *
 * In 2v2 mode (3 deals total):
 * Deal 1: Deals 4 cards to the table, then 3 cards to each of 4 players (16 cards total).
 * Deal 2 & 3: Deals 3 cards to each of 4 players (12 cards total, 0 to table).
 *
 * In 1v1 mode (6 deals total):
 * Deal 1: Deals 4 cards to the table, then 3 cards to each of 2 players (10 cards total).
 * Deal 2..6: Deals 3 cards to each of 2 players (6 cards total, 0 to table).
 */
export function executeDeal(
  deck: readonly CardId[],
  currentTable: readonly CardId[],
  dealerSeat: Seat,
  dealNumber: 1 | 2 | 3 | 4 | 5 | 6,
  mode: GameMode = "2v2"
): DealResult {
  let deckIndex = 0;
  const newTable = [...currentTable];
  const playerCount = mode === "1v1" ? 2 : 4;
  const cardsForPlayers = playerCount * 3;

  // In Deal 1, deal 4 cards to the table first
  if (dealNumber === 1) {
    const requiredCards = 4 + cardsForPlayers; // 10 in 1v1, 16 in 2v2
    if (deck.length < requiredCards) {
      throw new Error(
        `Insufficient cards in deck for Deal 1 (${mode}): ${deck.length} available, ${requiredCards} needed`
      );
    }
    for (let i = 0; i < 4; i++) {
      newTable.push(deck[deckIndex++]);
    }
  } else {
    if (deck.length < cardsForPlayers) {
      throw new Error(
        `Insufficient cards in deck for Deal ${dealNumber} (${mode}): ${deck.length} available, ${cardsForPlayers} needed`
      );
    }
  }

  // Deal 3 cards to each active player starting at getNextSeat(dealerSeat, mode)
  const hands: Record<Seat, CardId[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
  };

  let currentRecipient = getNextSeat(dealerSeat, mode);
  for (let p = 0; p < playerCount; p++) {
    for (let c = 0; c < 3; c++) {
      hands[currentRecipient].push(deck[deckIndex++]);
    }
    currentRecipient = getNextSeat(currentRecipient, mode);
  }

  const remainingDeck = deck.slice(deckIndex);

  return {
    remainingDeck,
    tableCardIds: newTable,
    handsBySeat: hands,
  };
}
