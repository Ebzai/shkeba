"use client";

import React from "react";
import type { Suit, Rank } from "@shkeba/game-engine";

interface GenovesiCourtProps {
  suit: Suit;
  rank: "jack" | "queen" | "king";
}

/**
 * Authentic Double-Headed Genovesi / Italian Court Figures (Ranks 8, 9, 10):
 * - Jack (Fante / الولد - 8): Double-headed Renaissance page with feathered beret, slashed sleeves, halberd/sword.
 * - Queen (Donna / البنت - 9): Double-headed Renaissance queen with crown, veil, holding a blooming rose flower/sceptre.
 * - King (Re / الشايب - 10): Double-headed Renaissance monarch with golden crown, beard, ermine mantle, sceptre.
 *
 * All figures have 180-degree vertical rotational symmetry across the diagonal dividing waistline.
 */
export function GenovesiCourtFigure({ suit, rank }: GenovesiCourtProps) {
  // Determine suit accent colors and icons
  const isRedSuit = suit === "dinari" || suit === "koba";
  const primaryColor = isRedSuit ? "#D32F2F" : "#1E3A8A";
  const secondaryColor = isRedSuit ? "#15803D" : "#B45309";
  const goldColor = "#EAB308";
  const darkGold = "#CA8A04";
  const outlineColor = "#1A1A1A";

  if (rank === "jack") {
    // JACK (Fante / الولد - 8)
    return (
      <div className={`court-figure-wrapper court-jack suit-${suit}`}>
        <svg
          viewBox="0 0 100 135"
          className="court-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Inner Decorative Frame */}
          <rect
            x="2"
            y="2"
            width="96"
            height="131"
            rx="3"
            fill="#FAF7F0"
            stroke={outlineColor}
            strokeWidth="1"
          />

          {/* TOP HALF FIGURE */}
          <g id="jack-top-half">
            {/* Background Arch */}
            <path
              d="M15 67.5 V35 Q50 15 85 35 V67.5 Z"
              fill={secondaryColor}
              opacity="0.2"
            />

            {/* Cape / Cloak */}
            <path
              d="M20 38 Q10 55 18 67.5 L82 67.5 Q90 55 80 38 Q50 30 20 38 Z"
              fill={primaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Shoulders & Renaissance Tunic */}
            <path
              d="M26 42 Q50 36 74 42 L72 67.5 L28 67.5 Z"
              fill={goldColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            {/* Slashed Sleeve Pattern */}
            <path d="M22 45 L32 58 M24 52 L34 65" stroke={secondaryColor} strokeWidth="3" />
            <path d="M78 45 L68 58 M76 52 L66 65" stroke={secondaryColor} strokeWidth="3" />

            {/* Embroidered Tunic Center / Ermine Collar */}
            <path
              d="M44 38 L56 38 L54 67.5 L46 67.5 Z"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />
            <circle cx="50" cy="46" r="1.5" fill={outlineColor} />
            <circle cx="50" cy="54" r="1.5" fill={outlineColor} />
            <circle cx="50" cy="62" r="1.5" fill={outlineColor} />

            {/* Neck & Face */}
            <rect x="44" y="30" width="12" height="10" fill="#FEE2E2" stroke={outlineColor} strokeWidth="1" />
            <path
              d="M38 22 Q38 36 50 36 Q62 36 62 22 Q62 10 50 10 Q38 10 38 22 Z"
              fill="#FEE2E2"
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Hair / Renaissance Bob */}
            <path
              d="M37 18 Q34 26 38 32 Q42 32 40 26 Q42 16 50 16 Q58 16 60 26 Q58 32 62 32 Q66 26 63 18 Z"
              fill="#78350F"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Facial Features */}
            {/* Eyes */}
            <ellipse cx="45" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
            <ellipse cx="55" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
            {/* Nose & Mouth */}
            <path d="M50 21 L49 26 L52 26" stroke={outlineColor} strokeWidth="1" strokeLinecap="round" />
            <path d="M47 29 Q50 31 53 29" stroke="#991B1B" strokeWidth="1.2" fill="none" />

            {/* Traditional Page Cap / Beret with Feather */}
            <path
              d="M34 14 Q50 6 66 14 Q70 18 64 20 Q50 16 36 20 Q30 18 34 14 Z"
              fill={secondaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            {/* Golden Ribbon on Cap */}
            <path d="M36 17 Q50 12 64 17" stroke={goldColor} strokeWidth="2" />
            {/* Feather Plume */}
            <path
              d="M62 14 Q78 4 82 12 Q75 14 65 16"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Weapon / Staff / Halberd */}
            <line x1="82" y1="18" x2="75" y2="67.5" stroke={darkGold} strokeWidth="2.5" />
            <path d="M80 16 L88 20 L82 26 Z" fill={goldColor} stroke={outlineColor} strokeWidth="1" />
          </g>

          {/* Center Dividing Diagonal Waistline */}
          <line x1="4" y1="67.5" x2="96" y2="67.5" stroke={outlineColor} strokeWidth="1.5" />
          <path
            d="M35 67.5 L45 63 L55 72 L65 67.5"
            stroke={goldColor}
            strokeWidth="2"
            fill="none"
          />

          {/* BOTTOM HALF FIGURE (Mirrored 180 degrees) */}
          <g transform="rotate(180 50 67.5)">
            {/* Background Arch */}
            <path
              d="M15 67.5 V35 Q50 15 85 35 V67.5 Z"
              fill={secondaryColor}
              opacity="0.2"
            />

            {/* Cape / Cloak */}
            <path
              d="M20 38 Q10 55 18 67.5 L82 67.5 Q90 55 80 38 Q50 30 20 38 Z"
              fill={primaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Shoulders & Renaissance Tunic */}
            <path
              d="M26 42 Q50 36 74 42 L72 67.5 L28 67.5 Z"
              fill={goldColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            {/* Slashed Sleeve Pattern */}
            <path d="M22 45 L32 58 M24 52 L34 65" stroke={secondaryColor} strokeWidth="3" />
            <path d="M78 45 L68 58 M76 52 L66 65" stroke={secondaryColor} strokeWidth="3" />

            {/* Embroidered Tunic Center / Ermine Collar */}
            <path
              d="M44 38 L56 38 L54 67.5 L46 67.5 Z"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />
            <circle cx="50" cy="46" r="1.5" fill={outlineColor} />
            <circle cx="50" cy="54" r="1.5" fill={outlineColor} />
            <circle cx="50" cy="62" r="1.5" fill={outlineColor} />

            {/* Neck & Face */}
            <rect x="44" y="30" width="12" height="10" fill="#FEE2E2" stroke={outlineColor} strokeWidth="1" />
            <path
              d="M38 22 Q38 36 50 36 Q62 36 62 22 Q62 10 50 10 Q38 10 38 22 Z"
              fill="#FEE2E2"
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Hair */}
            <path
              d="M37 18 Q34 26 38 32 Q42 32 40 26 Q42 16 50 16 Q58 16 60 26 Q58 32 62 32 Q66 26 63 18 Z"
              fill="#78350F"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Facial Features */}
            <ellipse cx="45" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
            <ellipse cx="55" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
            <path d="M50 21 L49 26 L52 26" stroke={outlineColor} strokeWidth="1" strokeLinecap="round" />
            <path d="M47 29 Q50 31 53 29" stroke="#991B1B" strokeWidth="1.2" fill="none" />

            {/* Traditional Cap */}
            <path
              d="M34 14 Q50 6 66 14 Q70 18 64 20 Q50 16 36 20 Q30 18 34 14 Z"
              fill={secondaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            <path d="M36 17 Q50 12 64 17" stroke={goldColor} strokeWidth="2" />
            <path
              d="M62 14 Q78 4 82 12 Q75 14 65 16"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Weapon / Halberd */}
            <line x1="82" y1="18" x2="75" y2="67.5" stroke={darkGold} strokeWidth="2.5" />
            <path d="M80 16 L88 20 L82 26 Z" fill={goldColor} stroke={outlineColor} strokeWidth="1" />
          </g>
        </svg>
      </div>
    );
  }

  if (rank === "queen") {
    // QUEEN (Donna / البنت - 9)
    return (
      <div className={`court-figure-wrapper court-queen suit-${suit}`}>
        <svg
          viewBox="0 0 100 135"
          className="court-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Inner Decorative Frame */}
          <rect
            x="2"
            y="2"
            width="96"
            height="131"
            rx="3"
            fill="#FAF7F0"
            stroke={outlineColor}
            strokeWidth="1"
          />

          {/* TOP HALF QUEEN */}
          <g id="queen-top-half">
            {/* Flowing Royal Veil */}
            <path
              d="M32 18 Q20 35 22 67.5 L78 67.5 Q80 35 68 18 Z"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Renaissance Gown / Bodice */}
            <path
              d="M25 40 Q50 32 75 40 L70 67.5 L30 67.5 Z"
              fill={primaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            {/* Green / Gold Brocade Inset */}
            <path
              d="M38 42 L62 42 L58 67.5 L42 67.5 Z"
              fill={secondaryColor}
              stroke={outlineColor}
              strokeWidth="1"
            />
            <path d="M42 45 L58 65 M58 45 L42 65" stroke={goldColor} strokeWidth="1.5" />

            {/* Neck & Royal Pearl Necklace */}
            <rect x="43" y="32" width="14" height="9" fill="#FEE2E2" stroke={outlineColor} strokeWidth="0.8" />
            <path d="M41 38 Q50 43 59 38" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

            {/* Noble Face */}
            <path
              d="M39 20 Q39 34 50 34 Q61 34 61 20 Q61 10 50 10 Q39 10 39 20 Z"
              fill="#FEE2E2"
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Blonde / Auburn Braided Hair */}
            <path
              d="M38 18 Q35 26 38 30 Q42 28 41 22 Q44 14 50 14 Q56 14 59 22 Q58 28 62 30 Q65 26 62 18 Z"
              fill="#B45309"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Queen Facial Features */}
            <ellipse cx="45" cy="22" rx="1.6" ry="1.2" fill={outlineColor} />
            <ellipse cx="55" cy="22" rx="1.6" ry="1.2" fill={outlineColor} />
            <path d="M50 21 L49.5 25 L51.5 25" stroke={outlineColor} strokeWidth="0.9" strokeLinecap="round" />
            <path d="M47 28 Q50 30.5 53 28" stroke="#DC2626" strokeWidth="1.5" fill="none" />

            {/* Golden Queen Crown / Coronet */}
            <path
              d="M38 14 L42 8 L46 12 L50 6 L54 12 L58 8 L62 14 Z"
              fill={goldColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            <circle cx="50" cy="7.5" r="1.5" fill="#EF4444" />
            <circle cx="42" cy="9.5" r="1.2" fill="#22C55E" />
            <circle cx="58" cy="9.5" r="1.2" fill="#22C55E" />

            {/* Queen Holding Traditional Rose Flower / Sceptre (as in reference image 1) */}
            <path d="M22 62 Q26 48 32 38" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
            {/* Green Leaf */}
            <path d="M26 50 Q32 46 29 44 Q24 46 26 50 Z" fill="#22C55E" stroke={outlineColor} strokeWidth="0.8" />
            {/* Blooming Red Rose */}
            <circle cx="32" cy="36" r="5" fill="#DC2626" stroke={outlineColor} strokeWidth="1" />
            <circle cx="32" cy="36" r="2.5" fill="#EF4444" />
            <path d="M30 34 Q32 32 34 34 Q36 36 34 38 Q32 40 30 38 Z" fill="#B91C1C" />
          </g>

          {/* Center Dividing Diagonal Waistline */}
          <line x1="4" y1="67.5" x2="96" y2="67.5" stroke={outlineColor} strokeWidth="1.5" />
          <path
            d="M30 67.5 Q50 60 70 67.5"
            stroke={goldColor}
            strokeWidth="2.5"
            fill="none"
          />

          {/* BOTTOM HALF QUEEN (Mirrored 180 degrees) */}
          <g transform="rotate(180 50 67.5)">
            {/* Flowing Royal Veil */}
            <path
              d="M32 18 Q20 35 22 67.5 L78 67.5 Q80 35 68 18 Z"
              fill="#FFFFFF"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Renaissance Gown / Bodice */}
            <path
              d="M25 40 Q50 32 75 40 L70 67.5 L30 67.5 Z"
              fill={primaryColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            {/* Green / Gold Brocade Inset */}
            <path
              d="M38 42 L62 42 L58 67.5 L42 67.5 Z"
              fill={secondaryColor}
              stroke={outlineColor}
              strokeWidth="1"
            />
            <path d="M42 45 L58 65 M58 45 L42 65" stroke={goldColor} strokeWidth="1.5" />

            {/* Neck & Royal Pearl Necklace */}
            <rect x="43" y="32" width="14" height="9" fill="#FEE2E2" stroke={outlineColor} strokeWidth="0.8" />
            <path d="M41 38 Q50 43 59 38" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

            {/* Noble Face */}
            <path
              d="M39 20 Q39 34 50 34 Q61 34 61 20 Q61 10 50 10 Q39 10 39 20 Z"
              fill="#FEE2E2"
              stroke={outlineColor}
              strokeWidth="1.2"
            />

            {/* Hair */}
            <path
              d="M38 18 Q35 26 38 30 Q42 28 41 22 Q44 14 50 14 Q56 14 59 22 Q58 28 62 30 Q65 26 62 18 Z"
              fill="#B45309"
              stroke={outlineColor}
              strokeWidth="1"
            />

            {/* Facial Features */}
            <ellipse cx="45" cy="22" rx="1.6" ry="1.2" fill={outlineColor} />
            <ellipse cx="55" cy="22" rx="1.6" ry="1.2" fill={outlineColor} />
            <path d="M50 21 L49.5 25 L51.5 25" stroke={outlineColor} strokeWidth="0.9" strokeLinecap="round" />
            <path d="M47 28 Q50 30.5 53 28" stroke="#DC2626" strokeWidth="1.5" fill="none" />

            {/* Golden Queen Crown */}
            <path
              d="M38 14 L42 8 L46 12 L50 6 L54 12 L58 8 L62 14 Z"
              fill={goldColor}
              stroke={outlineColor}
              strokeWidth="1.2"
            />
            <circle cx="50" cy="7.5" r="1.5" fill="#EF4444" />
            <circle cx="42" cy="9.5" r="1.2" fill="#22C55E" />
            <circle cx="58" cy="9.5" r="1.2" fill="#22C55E" />

            {/* Blooming Rose Flower */}
            <path d="M22 62 Q26 48 32 38" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
            <path d="M26 50 Q32 46 29 44 Q24 46 26 50 Z" fill="#22C55E" stroke={outlineColor} strokeWidth="0.8" />
            <circle cx="32" cy="36" r="5" fill="#DC2626" stroke={outlineColor} strokeWidth="1" />
            <circle cx="32" cy="36" r="2.5" fill="#EF4444" />
            <path d="M30 34 Q32 32 34 34 Q36 36 34 38 Q32 40 30 38 Z" fill="#B91C1C" />
          </g>
        </svg>
      </div>
    );
  }

  // KING (Re / الشايب - 10)
  return (
    <div className={`court-figure-wrapper court-king suit-${suit}`}>
      <svg
        viewBox="0 0 100 135"
        className="court-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Inner Decorative Frame */}
        <rect
          x="2"
          y="2"
          width="96"
          height="131"
          rx="3"
          fill="#FAF7F0"
          stroke={outlineColor}
          strokeWidth="1"
        />

        {/* TOP HALF KING */}
        <g id="king-top-half">
          {/* Royal Mantle / Ermine Cloak */}
          <path
            d="M16 40 Q12 55 18 67.5 L82 67.5 Q88 55 84 40 Q50 30 16 40 Z"
            fill={primaryColor}
            stroke={outlineColor}
            strokeWidth="1.2"
          />

          {/* Broad White Ermine Fur Collar */}
          <path
            d="M24 40 Q50 32 76 40 Q70 54 50 56 Q30 54 24 40 Z"
            fill="#FFFFFF"
            stroke={outlineColor}
            strokeWidth="1"
          />
          {/* Ermine Tails (Black spots) */}
          <path d="M34 47 L36 51 M50 49 L50 53 M66 47 L64 51" stroke={outlineColor} strokeWidth="2" strokeLinecap="round" />

          {/* Royal Sceptre */}
          <line x1="22" y1="20" x2="30" y2="67.5" stroke={darkGold} strokeWidth="3" />
          <circle cx="22" cy="18" r="4" fill={goldColor} stroke={outlineColor} strokeWidth="1" />
          <path d="M22 12 L22 16 M20 14 L24 14" stroke={goldColor} strokeWidth="1.5" />

          {/* King Robe Center / Gold Filigree */}
          <path
            d="M42 56 L58 56 L56 67.5 L44 67.5 Z"
            fill={goldColor}
            stroke={outlineColor}
            strokeWidth="1"
          />
          <circle cx="50" cy="62" r="2" fill="#DC2626" />

          {/* King Face & Majestic Beard */}
          <path
            d="M38 22 Q38 36 50 38 Q62 36 62 22 Q62 10 50 10 Q38 10 38 22 Z"
            fill="#FEE2E2"
            stroke={outlineColor}
            strokeWidth="1.2"
          />

          {/* Full Flowing Beard & Moustache */}
          <path
            d="M38 26 Q36 44 50 46 Q64 44 62 26 Q56 34 50 34 Q44 34 38 26 Z"
            fill="#E5E7EB"
            stroke={outlineColor}
            strokeWidth="1.2"
          />
          {/* Moustache */}
          <path
            d="M42 29 Q50 33 58 29 Q50 27 42 29 Z"
            fill="#D1D5DB"
            stroke={outlineColor}
            strokeWidth="1"
          />

          {/* King Facial Features */}
          <ellipse cx="44" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
          <ellipse cx="56" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
          <path d="M50 20 L49 26 L52 26" stroke={outlineColor} strokeWidth="1.2" strokeLinecap="round" />

          {/* Grand Regal Golden Crown */}
          <path
            d="M34 14 L36 6 L43 10 L50 3 L57 10 L64 6 L66 14 Z"
            fill={goldColor}
            stroke={outlineColor}
            strokeWidth="1.4"
          />
          {/* Crown Jewels */}
          <rect x="36" y="12" width="28" height="3" fill={primaryColor} stroke={outlineColor} strokeWidth="0.8" />
          <circle cx="50" cy="5" r="2" fill="#DC2626" />
          <circle cx="37" cy="8" r="1.5" fill="#2563EB" />
          <circle cx="63" cy="8" r="1.5" fill="#2563EB" />
        </g>

        {/* Center Dividing Diagonal Waistline */}
        <line x1="4" y1="67.5" x2="96" y2="67.5" stroke={outlineColor} strokeWidth="1.5" />
        <path
          d="M25 67.5 L35 62 L65 73 L75 67.5"
          stroke={goldColor}
          strokeWidth="2.5"
          fill="none"
        />

        {/* BOTTOM HALF KING (Mirrored 180 degrees) */}
        <g transform="rotate(180 50 67.5)">
          {/* Royal Mantle / Ermine Cloak */}
          <path
            d="M16 40 Q12 55 18 67.5 L82 67.5 Q88 55 84 40 Q50 30 16 40 Z"
            fill={primaryColor}
            stroke={outlineColor}
            strokeWidth="1.2"
          />

          {/* Broad White Ermine Fur Collar */}
          <path
            d="M24 40 Q50 32 76 40 Q70 54 50 56 Q30 54 24 40 Z"
            fill="#FFFFFF"
            stroke={outlineColor}
            strokeWidth="1"
          />
          <path d="M34 47 L36 51 M50 49 L50 53 M66 47 L64 51" stroke={outlineColor} strokeWidth="2" strokeLinecap="round" />

          {/* Royal Sceptre */}
          <line x1="22" y1="20" x2="30" y2="67.5" stroke={darkGold} strokeWidth="3" />
          <circle cx="22" cy="18" r="4" fill={goldColor} stroke={outlineColor} strokeWidth="1" />
          <path d="M22 12 L22 16 M20 14 L24 14" stroke={goldColor} strokeWidth="1.5" />

          {/* King Robe Center / Gold Filigree */}
          <path
            d="M42 56 L58 56 L56 67.5 L44 67.5 Z"
            fill={goldColor}
            stroke={outlineColor}
            strokeWidth="1"
          />
          <circle cx="50" cy="62" r="2" fill="#DC2626" />

          {/* King Face & Majestic Beard */}
          <path
            d="M38 22 Q38 36 50 38 Q62 36 62 22 Q62 10 50 10 Q38 10 38 22 Z"
            fill="#FEE2E2"
            stroke={outlineColor}
            strokeWidth="1.2"
          />

          {/* Full Flowing Beard & Moustache */}
          <path
            d="M38 26 Q36 44 50 46 Q64 44 62 26 Q56 34 50 34 Q44 34 38 26 Z"
            fill="#E5E7EB"
            stroke={outlineColor}
            strokeWidth="1.2"
          />
          <path
            d="M42 29 Q50 33 58 29 Q50 27 42 29 Z"
            fill="#D1D5DB"
            stroke={outlineColor}
            strokeWidth="1"
          />

          {/* King Facial Features */}
          <ellipse cx="44" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
          <ellipse cx="56" cy="22" rx="1.8" ry="1.2" fill={outlineColor} />
          <path d="M50 20 L49 26 L52 26" stroke={outlineColor} strokeWidth="1.2" strokeLinecap="round" />

          {/* Grand Regal Golden Crown */}
          <path
            d="M34 14 L36 6 L43 10 L50 3 L57 10 L64 6 L66 14 Z"
            fill={goldColor}
            stroke={outlineColor}
            strokeWidth="1.4"
          />
          <rect x="36" y="12" width="28" height="3" fill={primaryColor} stroke={outlineColor} strokeWidth="0.8" />
          <circle cx="50" cy="5" r="2" fill="#DC2626" />
          <circle cx="37" cy="8" r="1.5" fill="#2563EB" />
          <circle cx="63" cy="8" r="1.5" fill="#2563EB" />
        </g>
      </svg>
    </div>
  );
}
