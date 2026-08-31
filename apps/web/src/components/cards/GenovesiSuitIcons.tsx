"use client";

import React from "react";
import type { Suit } from "@shkeba/game-engine";

export interface SuitProps {
  size?: number;
  className?: string;
}

/**
 * Authentic Genovesi Italian Suit Symbols:
 * - Dinari (♦): Sharp faceted red diamond
 * - Kobba (♥): Classic Italian rounded red heart
 * - Spati (♣): Classic Italian 3-lobed black club with tapered stem
 * - Syoof (♠): Classic Italian pointed black spade with tapered stem
 */

export function DinariPip({ size = 24, className = "" }: SuitProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`suit-pip suit-dinari ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Traditional Genovesi Diamond Pip */}
      <path
        d="M16 2.5L28.5 16L16 29.5L3.5 16L16 2.5Z"
        fill="#D32F2F"
        stroke="#991B1B"
        strokeWidth="0.8"
      />
      {/* Subtle inner bevel / printed linework */}
      <path
        d="M16 5.5L25.5 16L16 26.5L6.5 16L16 5.5Z"
        fill="#E53935"
      />
    </svg>
  );
}

export function KobbaPip({ size = 24, className = "" }: SuitProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`suit-pip suit-koba ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Traditional Genovesi Heart Pip */}
      <path
        d="M16 28.5C15.2 27.8 4 18.5 4 11.2C4 6.5 7.6 3 12.2 3C14.8 3 15.6 4.2 16 5C16.4 4.2 17.2 3 19.8 3C24.4 3 28 6.5 28 11.2C28 18.5 16.8 27.8 16 28.5Z"
        fill="#D32F2F"
        stroke="#991B1B"
        strokeWidth="0.8"
      />
      {/* Subtle inner highlight */}
      <path
        d="M16 25.5C15.4 24.9 6 17 6 11.2C6 7.5 8.7 5 12.2 5C14.2 5 15.2 6 16 7C16.8 6 17.8 5 19.8 5C23.3 5 26 7.5 26 11.2C26 17 16.6 24.9 16 25.5Z"
        fill="#E53935"
      />
    </svg>
  );
}

export function SpatiPip({ size = 24, className = "" }: SuitProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`suit-pip suit-spati ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Traditional Genovesi Club Pip */}
      {/* Base stem */}
      <path
        d="M14.2 18.5H17.8L19.5 29H12.5L14.2 18.5Z"
        fill="#1E1E1E"
      />
      <path
        d="M11 29H21V30.5H11V29Z"
        fill="#1E1E1E"
      />
      {/* Left lobe */}
      <circle cx="9.5" cy="16" r="6.2" fill="#1E1E1E" />
      {/* Right lobe */}
      <circle cx="22.5" cy="16" r="6.2" fill="#1E1E1E" />
      {/* Top lobe */}
      <circle cx="16" cy="8.8" r="6.2" fill="#1E1E1E" />
      {/* Center fill */}
      <circle cx="16" cy="16" r="4.5" fill="#1E1E1E" />
    </svg>
  );
}

export function SyoofPip({ size = 24, className = "" }: SuitProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`suit-pip suit-syoof ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Traditional Genovesi Spade Pip */}
      {/* Base stem */}
      <path
        d="M14.5 19H17.5L19.5 29.5H12.5L14.5 19Z"
        fill="#1E1E1E"
      />
      <path
        d="M11 29.5H21V31H11V29.5Z"
        fill="#1E1E1E"
      />
      {/* Main Spade Body */}
      <path
        d="M16 2.5C16 2.5 5 14 5 19.5C5 23.5 8 25.5 11.5 25.5C14.5 25.5 16 23.5 16 23.5C16 23.5 17.5 25.5 20.5 25.5C24 25.5 27 23.5 27 19.5C27 14 16 2.5 16 2.5Z"
        fill="#1E1E1E"
      />
    </svg>
  );
}

export function GenovesiSuitPip({
  suit,
  size = 24,
  className = "",
}: {
  suit: Suit;
  size?: number;
  className?: string;
}) {
  switch (suit) {
    case "dinari":
      return <DinariPip size={size} className={className} />;
    case "koba":
      return <KobbaPip size={size} className={className} />;
    case "spati":
      return <SpatiPip size={size} className={className} />;
    case "syoof":
      return <SyoofPip size={size} className={className} />;
  }
}
