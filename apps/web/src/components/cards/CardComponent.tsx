"use client";

import React from "react";
import type { CardId, Suit, Rank } from "@shkeba/game-engine";
import { getCardSvgPath } from "./card-assets";
import { SHORT_RANK_NAMES_AR, SUIT_NAMES_AR } from "../../lib/formatters";
import { soundEngine } from "../../lib/audio/sound-engine";

export interface CardComponentProps {
  cardId: CardId;
  isSelected?: boolean;
  isPlayable?: boolean;
  isDisabled?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  className?: string;
  showSpecialBadge?: boolean;
}

export function CardComponent({
  cardId,
  isSelected = false,
  isPlayable = true,
  isDisabled = false,
  size = "md",
  onClick,
  className = "",
  showSpecialBadge = true,
}: CardComponentProps) {
  const [suitStr, rankStr] = cardId.split("-") as [Suit, Rank];
  const isSevenDinari = suitStr === "dinari" && rankStr === "7";
  const rankDisplay = SHORT_RANK_NAMES_AR[rankStr] || rankStr;
  const suitName = SUIT_NAMES_AR[suitStr] || suitStr;
  const svgPath = getCardSvgPath(cardId);

  const handleClick = (e: React.MouseEvent) => {
    if (isDisabled || !onClick) return;
    e.stopPropagation();
    soundEngine.triggerHaptic("light");
    onClick();
  };

  return (
    <div
      className={`card-item card-face card-${suitStr} card-${size} ${
        isSelected ? "card-selected" : ""
      } ${isPlayable ? "card-playable" : ""} ${
        isDisabled ? "card-disabled" : ""
      } ${isSevenDinari ? "card-seven-dinari" : ""} ${className}`}
      onClick={handleClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick && !isDisabled ? 0 : undefined}
      aria-label={`${rankDisplay} ${suitName}${
        isSevenDinari ? " - السبعة الحية" : ""
      }`}
    >
      {/* 7 Dinari Special Aura Banner */}
      {isSevenDinari && showSpecialBadge && (
        <div className="seven-dinari-badge" title="السبعة الحية">
          <span>★ السبعة الحية ★</span>
        </div>
      )}

      {/* Authoritative Figma SVG Artwork */}
      <div className="card-svg-container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={svgPath}
          alt={`${rankDisplay} ${suitName}`}
          className="card-svg-artwork"
          loading="eager"
          draggable={false}
        />
      </div>

      {/* Selection Glow / Checkmark */}
      {isSelected && (
        <div className="card-selected-indicator" aria-hidden="true">
          ✓
        </div>
      )}
    </div>
  );
}

