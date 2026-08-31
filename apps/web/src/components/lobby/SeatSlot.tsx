"use client";

import React from "react";
import type { RoomPlayerDTO, SeatNumber } from "@shkeba/protocol";
import { Badge } from "../ui/Badge";

export interface SeatSlotProps {
  seatNumber: SeatNumber;
  player?: RoomPlayerDTO;
  isCurrentPlayer: boolean;
}

export function SeatSlot({
  seatNumber,
  player,
  isCurrentPlayer,
}: SeatSlotProps) {
  const teamNumber = seatNumber % 2 === 0 ? 0 : 1;
  const teamColorClass = teamNumber === 0 ? "team-green" : "team-blue";

  const getSeatPositionTitle = () => {
    switch (seatNumber) {
      case 0:
        return "المقعد 1 (فريق 1)";
      case 1:
        return "المقعد 2 (فريق 2)";
      case 2:
        return "المقعد 3 (فريق 1 - الشريك)";
      case 3:
        return "المقعد 4 (فريق 2 - الشريك)";
    }
  };

  return (
    <div
      className={`seat-slot ${teamColorClass} ${
        player ? "seat-occupied" : "seat-empty"
      } ${isCurrentPlayer ? "seat-is-me" : ""}`}
      dir="rtl"
    >
      <div className="seat-header">
        <span className="seat-title">{getSeatPositionTitle()}</span>
        <Badge
          variant={teamNumber === 0 ? "green" : "blue"}
          size="sm"
        >
          {teamNumber === 0 ? "فريق 1" : "فريق 2"}
        </Badge>
      </div>

      <div className="seat-body">
        {player ? (
          <>
            <div className="seat-avatar">
              {player.avatarUrl ? (
                <img
                  src={player.avatarUrl}
                  alt={player.username}
                  className="seat-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="avatar-letter">
                  {player.username.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span
                className={`player-status-dot ${
                  player.isConnected ? "status-online" : "status-offline"
                }`}
                title={player.isConnected ? "متصل" : "منفصل"}
              />
            </div>
            <div className="seat-player-details">
              <div className="seat-player-name-row">
                <span className="seat-player-name">{player.username}</span>
                {isCurrentPlayer && (
                  <Badge variant="gold" size="sm">
                    أنت
                  </Badge>
                )}
              </div>
              <div className="seat-badges-row">
                {player.isHost && (
                  <span className="host-badge" title="منشئ الغرفة">
                    👑 المضيف
                  </span>
                )}
                <span className="seat-connection-label">
                  {player.isConnected ? "جاهز" : "غير متصل"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="seat-waiting">
            <span className="waiting-spinner">⏳</span>
            <span className="waiting-text">في انتظار انضمام لاعب...</span>
          </div>
        )}
      </div>
    </div>
  );
}
