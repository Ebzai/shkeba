"use client";

import React from "react";
import type { Suit } from "@shkeba/game-engine";
import { GenovesiSuitPip } from "./GenovesiSuitIcons";

export interface SuitIconProps {
  suit: Suit;
  className?: string;
  size?: number;
}

export function SuitIcon({ suit, className = "", size = 24 }: SuitIconProps) {
  return <GenovesiSuitPip suit={suit} size={size} className={className} />;
}
