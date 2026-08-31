"use client";

import React from "react";
import type { Suit } from "@shkeba/game-engine";

interface GenovesiAceProps {
  suit: Suit;
}

/**
 * Authentic Genovesi / El Borj Aces:
 * - Dinari (1): Prominent central red diamond + iconic black heraldic lion emblem underneath.
 * - Kobba (1): Prominent central red heart + iconic El Borj fortified tower emblem with 'EL BORJ' oval cartouche.
 * - Spati (1): Prominent central black club with traditional Italian floral hallmark engraving.
 * - Syoof (1): Prominent central black spade with traditional Italian floral hallmark engraving.
 */
export function GenovesiAce({ suit }: GenovesiAceProps) {
  switch (suit) {
    case "dinari":
      return (
        <div className="genovesi-ace-container ace-dinari">
          {/* Central Diamond */}
          <div className="ace-central-symbol">
            <svg
              viewBox="0 0 100 120"
              className="ace-svg-artwork"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Large Center Diamond */}
              <path
                d="M50 10 L85 60 L50 110 L15 60 Z"
                fill="#D32F2F"
                stroke="#8A1313"
                strokeWidth="2.5"
              />
              <path
                d="M50 16 L80 60 L50 104 L20 60 Z"
                fill="#E53935"
              />
              {/* Inner facet lines for authentic printing look */}
              <line x1="50" y1="16" x2="50" y2="104" stroke="#D32F2F" strokeWidth="1" />
              <line x1="20" y1="60" x2="80" y2="60" stroke="#D32F2F" strokeWidth="1" />
            </svg>
          </div>

          {/* Iconic Black Lion Heraldic Emblem (as shown in reference image 2) */}
          <div className="ace-emblem-cluster lion-emblem">
            <svg
              viewBox="0 0 60 50"
              className="ace-emblem-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Heraldic Lion"
            >
              {/* Heraldic Standing / Passant Lion */}
              {/* Body */}
              <path
                d="M20 28 C18 25 18 20 22 17 C26 14 34 16 38 18 C42 19 45 16 46 14 C48 11 48 8 45 6 C42 4 40 6 39 8"
                stroke="#1A1A1A"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Lion Head & Mane */}
              <path
                d="M17 18 C15 15 15 11 18 9 C20 7 24 8 26 11 C28 14 26 18 23 19 C20 20 18 19 17 18 Z"
                fill="#1A1A1A"
              />
              <path
                d="M14 13 C12 13 10 14 9 16 C9 18 11 19 13 19 C14 19 15 18 16 17"
                stroke="#1A1A1A"
                strokeWidth="2"
                fill="#1A1A1A"
              />
              {/* Crown / Ears on Lion */}
              <path d="M19 7 L21 5 L23 7 L25 5 L27 7" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
              {/* Lion Chest & Front Legs */}
              <path
                d="M17 20 C18 24 19 28 17 34 C16 37 14 41 12 43 C10 44 14 44 16 43 C18 41 20 36 21 32"
                fill="#1A1A1A"
              />
              {/* Raised Right Front Paw */}
              <path
                d="M17 23 C15 22 11 20 9 22 C7 24 8 26 11 26 C13 26 15 25 16 24"
                fill="#1A1A1A"
              />
              {/* Torso */}
              <path
                d="M21 24 C25 24 30 25 35 27 C37 28 37 32 35 36 C30 36 25 34 21 31 Z"
                fill="#1A1A1A"
              />
              {/* Hind Quarters & Legs */}
              <path
                d="M34 26 C37 25 41 27 42 30 C43 33 44 38 45 43 C46 44 42 44 40 42 C39 39 38 34 36 32 C34 35 33 40 32 43 C31 44 28 44 29 42 C30 38 31 32 33 27"
                fill="#1A1A1A"
              />
              {/* Raised Curved Tail */}
              <path
                d="M41 26 C44 23 48 18 49 13 C50 8 47 6 45 8 C43 10 46 14 44 18 C43 20 41 23 40 25"
                stroke="#1A1A1A"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tail Tuft */}
              <path
                d="M48 9 C50 6 54 8 53 11 C52 14 48 13 47 10 Z"
                fill="#1A1A1A"
              />
            </svg>
          </div>
        </div>
      );

    case "koba":
      return (
        <div className="genovesi-ace-container ace-koba">
          {/* Central Heart */}
          <div className="ace-central-symbol">
            <svg
              viewBox="0 0 100 110"
              className="ace-svg-artwork"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M50 98 C46 95 10 65 10 38 C10 20 22 8 37 8 C45 8 48 12 50 15 C52 12 55 8 63 8 C78 8 90 20 90 38 C90 65 54 95 50 98 Z"
                fill="#D32F2F"
                stroke="#8A1313"
                strokeWidth="2.5"
              />
              <path
                d="M50 89 C47 86 16 59 16 38 C16 23 26 13 37 13 C44 13 47 17 50 20 C53 17 56 13 63 13 C74 13 84 23 84 38 C84 59 53 86 50 89 Z"
                fill="#E53935"
              />
            </svg>
          </div>

          {/* Iconic EL BORJ Fortified Tower Cartouche (visible in reference image 1) */}
          <div className="ace-emblem-cluster el-borj-emblem">
            <svg
              viewBox="0 0 80 55"
              className="ace-emblem-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="El Borj Tower"
            >
              {/* Medieval Tower Illustration */}
              {/* Roof Spire / Weather-flag */}
              <path d="M40 4 L40 10" stroke="#1A1A1A" strokeWidth="1.2" />
              <path d="M40 5 L45 7 L40 9 Z" fill="#1A1A1A" />
              {/* Conical / Crenellated Top */}
              <path d="M34 10 L46 10 L48 14 L32 14 Z" fill="#1A1A1A" />
              {/* Battlements / Crenellations */}
              <rect x="33" y="10" width="3" height="3" fill="#FAF7F0" />
              <rect x="38.5" y="10" width="3" height="3" fill="#FAF7F0" />
              <rect x="44" y="10" width="3" height="3" fill="#FAF7F0" />
              {/* Main Stone Tower Body */}
              <path
                d="M33 14 L47 14 L48 28 L32 28 Z"
                fill="#FAF7F0"
                stroke="#1A1A1A"
                strokeWidth="1.4"
              />
              {/* Tower Window / Arrow Slit */}
              <rect x="38.5" y="17" width="3" height="5" rx="1.5" fill="#1A1A1A" />
              {/* Tower Base Wall */}
              <path d="M30 28 L50 28 L52 33 L28 33 Z" fill="#1A1A1A" />

              {/* Classic Oval Cartouche Ribbon with 'EL BORJ' */}
              <rect
                x="14"
                y="35"
                width="52"
                height="16"
                rx="8"
                fill="#FAF7F0"
                stroke="#1A1A1A"
                strokeWidth="1.4"
              />
              <text
                x="40"
                y="46.5"
                textAnchor="middle"
                fill="#1A1A1A"
                fontSize="8.5"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontWeight="800"
                letterSpacing="0.8"
              >
                EL BORJ
              </text>
            </svg>
          </div>
        </div>
      );

    case "spati":
      return (
        <div className="genovesi-ace-container ace-spati">
          {/* Central Club with Ornate Hallmark */}
          <div className="ace-central-symbol">
            <svg
              viewBox="0 0 100 120"
              className="ace-svg-artwork"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Upper Lobe */}
              <circle cx="50" cy="36" r="22" fill="#1A1A1A" />
              {/* Left Lobe */}
              <circle cx="28" cy="62" r="22" fill="#1A1A1A" />
              {/* Right Lobe */}
              <circle cx="72" cy="62" r="22" fill="#1A1A1A" />
              {/* Central Core */}
              <circle cx="50" cy="60" r="16" fill="#1A1A1A" />
              {/* Pedestal Stem */}
              <path
                d="M44 68 H56 L64 104 H36 L44 68 Z"
                fill="#1A1A1A"
              />
              <path d="M30 104 H70 V110 H30 V104 Z" fill="#1A1A1A" />

              {/* Traditional Italian Engraving Filigree Accents */}
              <path
                d="M50 20 C50 28 42 34 36 34"
                stroke="#FAF7F0"
                strokeWidth="1.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="50" cy="54" r="3" fill="#FAF7F0" />
            </svg>
          </div>

          {/* Traditional Italian Base Flourish */}
          <div className="ace-emblem-cluster flourish-emblem">
            <svg
              viewBox="0 0 60 25"
              className="ace-emblem-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 12 C18 4 25 18 30 12 C35 18 42 4 52 12"
                stroke="#1A1A1A"
                strokeWidth="1.5"
                fill="none"
              />
              <circle cx="30" cy="12" r="2" fill="#1A1A1A" />
              <path d="M22 17 L30 14 L38 17" stroke="#1A1A1A" strokeWidth="1.2" fill="none" />
            </svg>
          </div>
        </div>
      );

    case "syoof":
      return (
        <div className="genovesi-ace-container ace-syoof">
          {/* Central Spade with Ornate Hallmark */}
          <div className="ace-central-symbol">
            <svg
              viewBox="0 0 100 120"
              className="ace-svg-artwork"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Spade Body */}
              <path
                d="M50 12 C50 12 12 52 12 72 C12 87 23 94 35 94 C44 94 50 86 50 86 C50 86 56 94 65 94 C77 94 88 87 88 72 C88 52 50 12 50 12 Z"
                fill="#1A1A1A"
              />
              {/* Pedestal Stem */}
              <path
                d="M45 84 H55 L63 108 H37 L45 84 Z"
                fill="#1A1A1A"
              />
              <path d="M30 108 H70 V114 H30 V108 Z" fill="#1A1A1A" />

              {/* Traditional Italian Engraving Filigree Accents */}
              <path
                d="M50 26 C44 42 26 58 24 70"
                stroke="#FAF7F0"
                strokeWidth="1.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="50" cy="65" r="3" fill="#FAF7F0" />
            </svg>
          </div>

          {/* Traditional Italian Base Flourish */}
          <div className="ace-emblem-cluster flourish-emblem">
            <svg
              viewBox="0 0 60 25"
              className="ace-emblem-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 12 C18 4 25 18 30 12 C35 18 42 4 52 12"
                stroke="#1A1A1A"
                strokeWidth="1.5"
                fill="none"
              />
              <circle cx="30" cy="12" r="2" fill="#1A1A1A" />
              <path d="M22 17 L30 14 L38 17" stroke="#1A1A1A" strokeWidth="1.2" fill="none" />
            </svg>
          </div>
        </div>
      );
  }
}
