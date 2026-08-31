"use client";

import React from "react";
import type { Seat, PlayerView } from "@shkeba/game-engine";
import type { RoomDetailDTO } from "@shkeba/protocol";
import { CardBack } from "../cards/CardBack";
import { getRelativeSeatNameAr } from "../../lib/formatters";
import { PlayerEmoteBubble } from "./PlayerEmoteBubble";

export interface PlayerSeatViewProps {
  seat: Seat;
  playerView: PlayerView;
  roomDetail?: RoomDetailDTO | null;
  position: "top" | "left" | "right" | "bottom";
}

export function PlayerSeatView({
  seat,
  playerView,
  roomDetail,
  position,
}: PlayerSeatViewProps) {
  const isTurn = playerView.turnSeat === seat;
  const isMe = playerView.mySeat === seat;
  const isDealer = playerView.dealerSeat === seat;
  const handCount = playerView.handCountsBySeat[seat] ?? 0;
  const capturedCount = playerView.capturedCountsBySeat[seat] ?? 0;
  const teamNumber = seat % 2 === 0 ? 0 : 1;

  // Find player info from roomDetail
  const playerInfo = roomDetail?.players.find((p) => p.seat === seat);
  const playerName =
    playerInfo?.username ||
    (isMe ? "أنت" : `لاعب ${seat + 1}`);
  const isConnected = playerInfo?.isConnected ?? true;

  const roleLabel = getRelativeSeatNameAr(seat, playerView.mySeat, playerView.gameMode);

  return (
    <div
      className={`player-seat-container seat-pos-${position} team-${
        teamNumber === 0 ? "green" : "blue"
      } ${isTurn ? "seat-active-turn" : ""} ${
        !isConnected ? "seat-disconnected" : ""
      }`}
      dir="rtl"
      style={{ position: "relative" }}
    >
      {/* Floating Emote Bubble above seat */}
      <PlayerEmoteBubble seat={seat} />

      {/* Player Avatar & Info Card */}
      <div className="seat-badge-pill">
        <div
          className={`seat-avatar-small ${
            isTurn ? "avatar-active-glow animate-pulse" : ""
          }`}
        >
          {playerInfo?.avatarUrl ? (
            <img
              src={playerInfo.avatarUrl}
              alt={playerName}
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                objectFit: "cover",
              }}
              referrerPolicy="no-referrer"
            />
          ) : (
            <span>{playerName.slice(0, 1).toUpperCase()}</span>
          )}

          {/* Connection status indicator dot */}
          <span
            className={`seat-status-dot ${
              isConnected ? "dot-online" : "dot-offline"
            }`}
            title={isConnected ? "متصل" : "غير متصل"}
          />

          {/* Dealer Chip Indicator */}
          {isDealer && (
            <span className="dealer-chip" title="الموزّع (الديلر)">
              D
            </span>
          )}
        </div>

        <div className="seat-text-meta">
          <div className="seat-name-row">
            <span className="player-display-name">{playerName}</span>
            <span className="seat-num-tag">#{seat + 1}</span>
          </div>
          <span className="player-relation-label">{roleLabel}</span>
        </div>

        {isTurn && (
          <span className="turn-indicator-tag animate-pulse">
            {isMe ? "دورك" : "الدور الآن"}
          </span>
        )}
      </div>

      {/* Opponent / Partner Facedown Hand Representation */}
      {position !== "bottom" && handCount > 0 && (
        <div className="seat-hand-preview">
          {Array.from({ length: handCount }).map((_, idx) => (
            <div
              key={idx}
              className="mini-card-back-wrapper"
              style={{
                transform: `rotate(${(idx - (handCount - 1) / 2) * 8}deg)`,
              }}
            >
              <CardBack size="sm" />
            </div>
          ))}
        </div>
      )}

      {/* Captured Pile (اللمة) */}
      {capturedCount > 0 && (
        <div
          className="captured-pile-indicator"
          title={`الأوراق المحصودة: ${capturedCount} ورقة`}
        >
          <span className="pile-icon">📦</span>
          <span className="pile-count">{capturedCount}</span>
        </div>
      )}
    </div>
  );
}
