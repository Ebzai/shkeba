import { SUITS, RANKS, type CardId } from "../types/card.js";

/**
 * Generates the standard complete 40-card deck for Shkeba.
 */
export function createStandardDeck(): CardId[] {
  const deck: CardId[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(`${suit}-${rank}`);
    }
  }
  return deck;
}

/**
 * Shuffles an array of cards using Fisher-Yates algorithm.
 * Accepts an optional deterministic PRNG function (e.g. for testing).
 */
export function shuffleDeck(
  deck: readonly CardId[],
  randomFn: () => number = Math.random
): CardId[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled;
}

/**
 * Validates that an array of cards represents a valid complete 40-card Shkeba deck.
 */
export function validateDeckComplete(cards: readonly CardId[]): boolean {
  if (cards.length !== 40) return false;
  const unique = new Set(cards);
  if (unique.size !== 40) return false;

  const standard = createStandardDeck();
  return standard.every((c) => unique.has(c));
}
