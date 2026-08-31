"use client";

import React from "react";
import type { Seat } from "@shkeba/game-engine";
import { useGameSocket } from "../../contexts/SocketContext";

interface PlayerEmoteBubbleProps {
  seat: Seat;
}

export function PlayerEmoteBubble({ seat }: PlayerEmoteBubbleProps) {
  const { activeEmotes } = useGameSocket();
  const emoteData = activeEmotes[seat];

  if (!emoteData) return null;

  return (
    <div
      className="player-emote-bubble"
      style={{
        position: "absolute",
        top: "-42px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 50,
        background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
        color: "#fbbf24",
        border: "1.5px solid #d4af37",
        borderRadius: "18px",
        padding: "6px 14px",
        fontSize: "0.95rem",
        fontWeight: 700,
        boxShadow: "0 6px 20px rgba(0, 0, 0, 0.5), 0 0 12px rgba(212, 175, 55, 0.4)",
        whiteSpace: "nowrap",
        pointerEvents: "none",
        animation: "emotePop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
      }}
    >
      <span>{emoteData.emote}</span>
      {/* Speech bubble tail pointer */}
      <div
        style={{
          position: "absolute",
          bottom: "-6px",
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "6px solid transparent",
          borderRight: "6px solid transparent",
          borderTop: "6px solid #d4af37",
        }}
      />
    </div>
  );
}
