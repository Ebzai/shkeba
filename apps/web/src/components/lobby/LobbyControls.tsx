"use client";

import React from "react";
import { Button } from "../ui/Button";

export interface LobbyControlsProps {
  isHost: boolean;
  playerCount: number;
  requiredPlayers?: number;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  isLoading?: boolean;
}

export function LobbyControls({
  isHost,
  playerCount,
  requiredPlayers = 4,
  onStartMatch,
  onLeaveRoom,
  isLoading = false,
}: LobbyControlsProps) {
  const canStart = isHost && playerCount >= requiredPlayers;

  return (
    <div className="lobby-controls-bar" dir="rtl">
      <div className="lobby-status-hint">
        {!isHost && (
          <p className="hint-text">
            في انتظار قيام منشئ الغرفة ببدء المباراة بعد اكتمال {requiredPlayers} لاعبين...
          </p>
        )}
        {isHost && playerCount < requiredPlayers && (
          <p className="hint-text warning-text">
            يجب انتظار انضمام {requiredPlayers - playerCount} لاعب إضافي لتتمكن من بدء المباراة.
          </p>
        )}
        {isHost && playerCount >= requiredPlayers && (
          <p className="hint-text success-text">
            اكتمل العدد ({requiredPlayers} لاعبين)! يمكنك الآن بدء المباراة.
          </p>
        )}
      </div>

      <div className="lobby-buttons-row">
        {isHost ? (
          <Button
            variant="gold"
            size="lg"
            disabled={!canStart || isLoading}
            isLoading={isLoading}
            onClick={onStartMatch}
            className="start-match-btn"
            title={
              canStart
                ? "ابدأ المباراة الآن"
                : `في انتظار اكتمال ${requiredPlayers} لاعبين (${playerCount}/${requiredPlayers})`
            }
          >
            {canStart
              ? "بدء المباراة الآن 🎴"
              : `بدء المباراة (${playerCount}/${requiredPlayers} لاعبين) 🎴`}
          </Button>
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "14px",
              background: "rgba(30, 41, 59, 0.7)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              color: "#94a3b8",
              fontSize: "0.95rem",
              fontWeight: 600,
            }}
          >
            <span>⏳</span>
            <span>
              {playerCount >= requiredPlayers
                ? `اكتمل اللاعبون (${requiredPlayers}/${requiredPlayers}) - في انتظار بدء المضيف...`
                : `في انتظار اكتمال اللاعبين (${playerCount}/${requiredPlayers})...`}
            </span>
          </div>
        )}
        <Button
          variant="danger"
          size="md"
          onClick={onLeaveRoom}
          disabled={isLoading}
        >
          مغادرة الغرفة 🚪
        </Button>
      </div>
    </div>
  );
}
