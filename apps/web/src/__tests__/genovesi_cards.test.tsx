import { describe, it, expect } from "vitest";
import React from "react";
import fs from "fs";
import path from "path";
import { renderToString } from "react-dom/server";
import { CardComponent } from "../components/cards/CardComponent";
import { CardBack } from "../components/cards/CardBack";
import { SuitIcon } from "../components/cards/SuitIcon";
import { CARD_SVG_MAP, getCardSvgPath, CARD_BACK_SVG_PATH } from "../components/cards/card-assets";
import { SUITS, RANKS, type CardId } from "@shkeba/game-engine";

describe("Genovesi / El Borj Authoritative 40-Card SVG Deck", () => {
  it("has exactly 4 suits and 10 ranks per suit making 40 cards total", () => {
    expect(SUITS.length).toBe(4);
    expect(RANKS.length).toBe(10);
    expect(SUITS.length * RANKS.length).toBe(40);
    expect(RANKS).toEqual(["1", "2", "3", "4", "5", "6", "7", "jack", "queen", "king"]);
  });

  it("maps all 40 CardIds to valid, distinct SVG asset paths", () => {
    const mappedIds = Object.keys(CARD_SVG_MAP);
    expect(mappedIds.length).toBe(40);

    const publicCardsDir = path.resolve(process.cwd(), "public");

    SUITS.forEach((suit) => {
      RANKS.forEach((rank) => {
        const cardId = `${suit}-${rank}` as CardId;
        const svgPath = getCardSvgPath(cardId);
        expect(svgPath).toBeDefined();
        expect(svgPath.startsWith("/cards/")).toBe(true);

        // Verify file exists on disk
        const filePath = path.join(publicCardsDir, svgPath);
        expect(fs.existsSync(filePath)).toBe(true);
      });
    });
  });

  it("strictly maps the exact authoritative Figma SVG files for all 4 suits", () => {
    // DINARI (AD, 2D..7D, 8D1, 9D1, 10D1)
    expect(getCardSvgPath("dinari-1")).toBe("/cards/AD 1.svg");
    expect(getCardSvgPath("dinari-2")).toBe("/cards/2D 1.svg");
    expect(getCardSvgPath("dinari-3")).toBe("/cards/3D 1.svg");
    expect(getCardSvgPath("dinari-4")).toBe("/cards/4D 1.svg");
    expect(getCardSvgPath("dinari-5")).toBe("/cards/5D 1.svg");
    expect(getCardSvgPath("dinari-6")).toBe("/cards/6D 1.svg");
    expect(getCardSvgPath("dinari-7")).toBe("/cards/7D 1.svg");
    expect(getCardSvgPath("dinari-jack")).toBe("/cards/8D1.svg");
    expect(getCardSvgPath("dinari-queen")).toBe("/cards/9D1.svg");
    expect(getCardSvgPath("dinari-king")).toBe("/cards/10D1.svg");

    // KOBA / HEARTS (AH, 2H..7H, 8H1, 9H1, 10H1)
    expect(getCardSvgPath("koba-1")).toBe("/cards/AH 1.svg");
    expect(getCardSvgPath("koba-2")).toBe("/cards/2H 1.svg");
    expect(getCardSvgPath("koba-3")).toBe("/cards/3H 1.svg");
    expect(getCardSvgPath("koba-4")).toBe("/cards/4H 1.svg");
    expect(getCardSvgPath("koba-5")).toBe("/cards/5H 1.svg");
    expect(getCardSvgPath("koba-6")).toBe("/cards/6H 1.svg");
    expect(getCardSvgPath("koba-7")).toBe("/cards/7H 1.svg");
    expect(getCardSvgPath("koba-jack")).toBe("/cards/8H1.svg");
    expect(getCardSvgPath("koba-queen")).toBe("/cards/9H1.svg");
    expect(getCardSvgPath("koba-king")).toBe("/cards/10H1.svg");

    // SPATI / CLUBS (AC, 2C..7C, 8c1, 9c1, 10c1)
    expect(getCardSvgPath("spati-1")).toBe("/cards/AC 1.svg");
    expect(getCardSvgPath("spati-2")).toBe("/cards/2C 1.svg");
    expect(getCardSvgPath("spati-3")).toBe("/cards/3C 1.svg");
    expect(getCardSvgPath("spati-4")).toBe("/cards/4C 1.svg");
    expect(getCardSvgPath("spati-5")).toBe("/cards/5C 1.svg");
    expect(getCardSvgPath("spati-6")).toBe("/cards/6C 1.svg");
    expect(getCardSvgPath("spati-7")).toBe("/cards/7C 1.svg");
    expect(getCardSvgPath("spati-jack")).toBe("/cards/8c1.svg");
    expect(getCardSvgPath("spati-queen")).toBe("/cards/9c1.svg");
    expect(getCardSvgPath("spati-king")).toBe("/cards/10c1.svg");

    // SYOOF / SPADES (AS, 2S..7S, 8S1, 9S1, 10S1)
    expect(getCardSvgPath("syoof-1")).toBe("/cards/AS 1.svg");
    expect(getCardSvgPath("syoof-2")).toBe("/cards/2S 1.svg");
    expect(getCardSvgPath("syoof-3")).toBe("/cards/3S 1.svg");
    expect(getCardSvgPath("syoof-4")).toBe("/cards/4S 1.svg");
    expect(getCardSvgPath("syoof-5")).toBe("/cards/5S 1.svg");
    expect(getCardSvgPath("syoof-6")).toBe("/cards/6S 1.svg");
    expect(getCardSvgPath("syoof-7")).toBe("/cards/7S 1.svg");
    expect(getCardSvgPath("syoof-jack")).toBe("/cards/8S1.svg");
    expect(getCardSvgPath("syoof-queen")).toBe("/cards/9S1.svg");
    expect(getCardSvgPath("syoof-king")).toBe("/cards/10S1.svg");
  });

  it("renders all 40 cards with authoritative SVG image element without crashing", () => {
    SUITS.forEach((suit) => {
      RANKS.forEach((rank) => {
        const cardId = `${suit}-${rank}` as CardId;
        const html = renderToString(<CardComponent cardId={cardId} />);
        expect(html).toContain("card-item");
        expect(html).toContain(`card-${suit}`);
        expect(html).toContain("card-svg-artwork");
        expect(html).toContain(getCardSvgPath(cardId));
      });
    });
  });

  it("renders 7 Dinari (السبعة الحية) with the special aura badge and classes", () => {
    const html = renderToString(<CardComponent cardId="dinari-7" showSpecialBadge={true} />);
    expect(html).toContain("card-seven-dinari");
    expect(html).toContain("seven-dinari-badge");
    expect(html).toContain("السبعة الحية");
    expect(html).toContain("/cards/7D 1.svg");
  });

  it("renders 6 Dinari as a standard card without separate badge", () => {
    const html = renderToString(<CardComponent cardId="dinari-6" showSpecialBadge={true} />);
    expect(html).toContain("card-dinari");
    expect(html).toContain("/cards/6D 1.svg");
    expect(html).not.toContain("seven-dinari-badge");
  });

  it("renders selected, playable, and disabled states correctly", () => {
    const selectedHtml = renderToString(<CardComponent cardId="dinari-1" isSelected={true} />);
    expect(selectedHtml).toContain("card-selected");
    expect(selectedHtml).toContain("card-selected-indicator");

    const disabledHtml = renderToString(<CardComponent cardId="dinari-1" isDisabled={true} />);
    expect(disabledHtml).toContain("card-disabled");

    const playableHtml = renderToString(<CardComponent cardId="dinari-1" isPlayable={true} />);
    expect(playableHtml).toContain("card-playable");
  });

  it("renders authoritative Card Back with SVG asset and count", () => {
    const html = renderToString(<CardBack size="md" count={4} />);
    expect(html).toContain("card-back");
    expect(html).toContain("card-back-artwork");
    expect(html).toContain(CARD_BACK_SVG_PATH);
    expect(html).toContain("card-count-badge");
    expect(html).toContain("4");

    // Verify card-back asset exists on disk
    const publicDir = path.resolve(process.cwd(), "public");
    const filePath = path.join(publicDir, CARD_BACK_SVG_PATH);
    expect(fs.existsSync(filePath)).toBe(true);
  });

  it("renders all 4 SuitIcons properly", () => {
    SUITS.forEach((suit) => {
      const html = renderToString(<SuitIcon suit={suit} />);
      expect(html).toContain(`suit-${suit}`);
    });
  });
});

