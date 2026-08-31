"use client";

import React from "react";
import type { Suit, Rank } from "@shkeba/game-engine";
import { GenovesiSuitPip } from "./GenovesiSuitIcons";

interface GenovesiPipLayoutProps {
  suit: Suit;
  rank: Rank;
  isSevenDinari?: boolean;
  isBerbila?: boolean;
}

/**
 * Traditional Genovesi / Italian Pip Compositions (Ranks 2 to 7):
 * - 2: Two vertical pips (top and bottom)
 * - 3: Three pips along the diagonal (top-left, center, bottom-right)
 * - 4: Four pips in rectangular 2x2 grid
 * - 5: Five pips in quincunx layout (4 corners + 1 center)
 * - 6: Six pips in 2 vertical columns of 3 (left 3, right 3)
 * - 7: Seven pips in authentic Genovesi pattern (3 on left, 3 on right, 1 center)
 */
export function GenovesiPipLayout({
  suit,
  rank,
  isSevenDinari = false,
  isBerbila = false,
}: GenovesiPipLayoutProps) {
  const pipSize = 22;

  switch (rank) {
    case "2":
      return (
        <div className="genovesi-pips-grid pips-layout-2">
          <div className="pip-pos pip-top">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-bottom">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    case "3":
      return (
        <div className="genovesi-pips-grid pips-layout-3">
          <div className="pip-pos pip-diag-tl">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-diag-mid">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-diag-br">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    case "4":
      return (
        <div className="genovesi-pips-grid pips-layout-4">
          <div className="pip-pos pip-tl">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-tr">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-bl">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-br">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    case "5":
      return (
        <div className="genovesi-pips-grid pips-layout-5">
          <div className="pip-pos pip-tl">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-tr">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-center">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-bl">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-br">
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    case "6":
      return (
        <div className={`genovesi-pips-grid pips-layout-6 ${isBerbila ? "berbila-card" : ""}`}>
          <div className="pip-col pip-col-left">
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-col pip-col-right">
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    case "7":
      return (
        <div className={`genovesi-pips-grid pips-layout-7 ${isSevenDinari ? "seven-dinari-card" : ""}`}>
          <div className="pip-col pip-col-left">
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
          <div className="pip-pos pip-center-exact">
            <GenovesiSuitPip suit={suit} size={pipSize + (isSevenDinari ? 4 : 0)} />
            {isSevenDinari && (
              <span className="seven-dinari-sparkle" aria-hidden="true">★</span>
            )}
          </div>
          <div className="pip-col pip-col-right">
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
            <GenovesiSuitPip suit={suit} size={pipSize} />
          </div>
        </div>
      );

    default:
      return null;
  }
}
