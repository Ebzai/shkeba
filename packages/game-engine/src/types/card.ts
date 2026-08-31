/**
 * Card Model and Types
 */

export const SUITS = ["dinari", "spati", "koba", "syoof"] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "jack",
  "queen",
  "king",
] as const;
export type Rank = (typeof RANKS)[number];

export type CardId = `${Suit}-${Rank}`;

export interface Card {
  readonly id: CardId;
  readonly suit: Suit;
  readonly rank: Rank;
  readonly value: number;
}

export const RANK_VALUES: Record<Rank, number> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  jack: 8,
  queen: 9,
  king: 10,
};

/**
 * Parses a cardId into its Card object.
 */
export function parseCardId(cardId: CardId): Card {
  const [suitStr, rankStr] = cardId.split("-");
  const suit = suitStr as Suit;
  const rank = rankStr as Rank;

  if (!SUITS.includes(suit) || !RANKS.includes(rank)) {
    throw new Error(`Invalid Card ID: ${cardId}`);
  }

  return {
    id: cardId,
    suit,
    rank,
    value: RANK_VALUES[rank],
  };
}

/**
 * Returns the numeric value for a given CardId.
 */
export function getCardValue(cardId: CardId): number {
  const [, rankStr] = cardId.split("-");
  const rank = rankStr as Rank;
  const value = RANK_VALUES[rank];
  if (value === undefined) {
    throw new Error(`Unknown rank in Card ID: ${cardId}`);
  }
  return value;
}

/**
 * Returns the Suit for a given CardId.
 */
export function getCardSuit(cardId: CardId): Suit {
  const [suitStr] = cardId.split("-");
  return suitStr as Suit;
}

/**
 * Returns the Rank for a given CardId.
 */
export function getCardRank(cardId: CardId): Rank {
  const [, rankStr] = cardId.split("-");
  return rankStr as Rank;
}
