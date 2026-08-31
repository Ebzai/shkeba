"use client";

import React from "react";
import { CARD_BACK_SVG_PATH } from "./card-assets";

export interface CardBackProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  count?: number;
}

/**
 * Authoritative Card Back Component.
 * - Renders the authoritative card-back SVG directly.
 * - Perfectly scales across small, medium, and large responsive sizes.
 * - Renders opponent/table card count badges without distortion.
 */
export function CardBack({ className = "", size = "md", count }: CardBackProps) {
  return (
    <div
      className={`card-item card-back card-${size} ${className}`}
      aria-label="ورقة مقلوبة"
    >
      <div className="card-back-svg-container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={CARD_BACK_SVG_PATH}
          alt="ورقة مقلوبة"
          className="card-back-artwork"
          loading="eager"
          draggable={false}
        />
      </div>

      {typeof count === "number" && (
        <span className="card-count-badge">{count}</span>
      )}
    </div>
  );
}

