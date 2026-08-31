import type { CardId } from "@shkeba/game-engine";

/**
 * Authoritative 40-Card Genovesi / El Borj Deck Mapping
 * Maps each logical CardId to its corresponding SVG file in /cards/.
 */
export const CARD_SVG_MAP: Record<CardId, string> = {
  // DINARI (Diamonds / Denari)
  "dinari-1": "/cards/AD 1.svg",
  "dinari-2": "/cards/2D 1.svg",
  "dinari-3": "/cards/3D 1.svg",
  "dinari-4": "/cards/4D 1.svg",
  "dinari-5": "/cards/5D 1.svg",
  "dinari-6": "/cards/6D 1.svg",
  "dinari-7": "/cards/7D 1.svg",
  "dinari-jack": "/cards/8D1.svg",
  "dinari-queen": "/cards/9D1.svg",
  "dinari-king": "/cards/10D1.svg",

  // KOBA (Hearts / Coppe)
  "koba-1": "/cards/AH 1.svg",
  "koba-2": "/cards/2H 1.svg",
  "koba-3": "/cards/3H 1.svg",
  "koba-4": "/cards/4H 1.svg",
  "koba-5": "/cards/5H 1.svg",
  "koba-6": "/cards/6H 1.svg",
  "koba-7": "/cards/7H 1.svg",
  "koba-jack": "/cards/8H1.svg",
  "koba-queen": "/cards/9H1.svg",
  "koba-king": "/cards/10H1.svg",

  // SPATI (Clubs / Bastoni)
  "spati-1": "/cards/AC 1.svg",
  "spati-2": "/cards/2C 1.svg",
  "spati-3": "/cards/3C 1.svg",
  "spati-4": "/cards/4C 1.svg",
  "spati-5": "/cards/5C 1.svg",
  "spati-6": "/cards/6C 1.svg",
  "spati-7": "/cards/7C 1.svg",
  "spati-jack": "/cards/8c1.svg",
  "spati-queen": "/cards/9c1.svg",
  "spati-king": "/cards/10c1.svg",

  // SYOOF (Spades / Spade)
  "syoof-1": "/cards/AS 1.svg",
  "syoof-2": "/cards/2S 1.svg",
  "syoof-3": "/cards/3S 1.svg",
  "syoof-4": "/cards/4S 1.svg",
  "syoof-5": "/cards/5S 1.svg",
  "syoof-6": "/cards/6S 1.svg",
  "syoof-7": "/cards/7S 1.svg",
  "syoof-jack": "/cards/8S1.svg",
  "syoof-queen": "/cards/9S1.svg",
  "syoof-king": "/cards/10S1.svg",
};

/**
 * Returns the authoritative SVG asset path for a given CardId.
 */
export function getCardSvgPath(cardId: CardId): string {
  const path = CARD_SVG_MAP[cardId];
  if (!path) {
    throw new Error(`Unknown CardId mapping for asset: ${cardId}`);
  }
  return path;
}

/**
 * Authoritative SVG asset path for facedown Card Back.
 */
export const CARD_BACK_SVG_PATH = "/cards/card-back.svg";

