"use client";

import React, { useState } from "react";
import type { PlayerView } from "@shkeba/game-engine";
import { Badge } from "../ui/Badge";
import { getDealNameAr } from "../../lib/formatters";
import { DetailedScoreModal } from "./DetailedScoreModal";

export interface ScoreboardProps {
  playerView: PlayerView;
  onLeaveClick?: () => void;
}

export function Scoreboard({ playerView, onLeaveClick }: ScoreboardProps) {
  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);
  const team0Score = playerView.matchScoreByTeam[0];
  const team1Score = playerView.matchScoreByTeam[1];
  const targetScore = playerView.targetScore;
  const is1v1 = playerView.gameMode === "1v1";
  const maxDeals = is1v1 ? 6 : 3;

  // Count shkebas for each team in the current round
  const team0Shkebas = playerView.shkebasInCurrentRound.filter(
    (s) => s.team === 0
  ).length;
  const team1Shkebas = playerView.shkebasInCurrentRound.filter(
    (s) => s.team === 1
  ).length;

  const safira0 = playerView.nineDinariCountByTeam?.[0] || 0;
  const safira1 = playerView.nineDinariCountByTeam?.[1] || 0;

  const isTeam0Mine = playerView.myTeam === 0;

  return (
    <header className="game-scoreboard-bar" dir="rtl">
      {/* Team 0 Score */}
      <div
        className={`team-score-card team-green ${
          isTeam0Mine ? "my-team-card" : ""
        }`}
      >
        <div className="team-score-header">
          <span className="team-badge-circle">1</span>
          <span className="team-name">
            {is1v1 ? (isTeam0Mine ? "أنت (لاعب 1)" : "الخصم (لاعب 1)") : `الفريق 1 ${isTeam0Mine ? "(فريقك)" : ""}`}
          </span>
        </div>
        <div className="team-score-numbers">
          <span className="current-pts">{team0Score}</span>
          <span className="target-pts">/ {targetScore}</span>
        </div>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "4px" }}>
          {team0Shkebas > 0 && (
            <span className="shkeba-mini-pill" title="شكبات الجولة الحالية">
              {team0Shkebas} شكبة 🔥
            </span>
          )}
          {safira0 > 0 && (
            <span
              className="safira-mini-pill"
              title="تصفيرتين 9 (أكل 9 ديناري مرتين)"
              style={{
                fontSize: "0.75rem",
                padding: "2px 6px",
                borderRadius: "6px",
                background: "rgba(234, 179, 8, 0.25)",
                color: "#fef08a",
                border: "1px solid rgba(234, 179, 8, 0.5)",
                fontWeight: 600,
              }}
            >
              ♦ 9: {safira0}/2 {safira0 >= 2 ? "🏆" : ""}
            </span>
          )}
        </div>
      </div>

      {/* Match Meta (Round, Deal, Turn) */}
      <div className="match-meta-center">
        <div className="round-deal-row">
          <Badge variant="gold" size="sm">
            {is1v1 ? "1 ضد 1" : "2 ضد 2"} • الجولة {playerView.roundNumber}
          </Badge>
          <span className="meta-separator">•</span>
          <span className="deal-label">{getDealNameAr(playerView.dealNumber, maxDeals)}</span>
        </div>
        <div className="deck-info-row" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="deck-icon">🂠</span>
          <span className="deck-text">
            البطاقات المتبقية: <strong>{playerView.deckCount}</strong>
          </span>
          <button
            type="button"
            className="btn-glass"
            onClick={() => setIsScoreModalOpen(true)}
            style={{
              padding: "2px 8px",
              fontSize: "0.75rem",
              borderRadius: "8px",
              background: "rgba(212, 175, 55, 0.2)",
              border: "1px solid rgba(212, 175, 55, 0.4)",
              color: "#fbbf24",
              cursor: "pointer",
            }}
          >
            📊 التفاصيل
          </button>
        </div>
      </div>

      <DetailedScoreModal
        isOpen={isScoreModalOpen}
        onClose={() => setIsScoreModalOpen(false)}
        playerView={playerView}
      />

      {/* Team 1 Score */}
      <div
        className={`team-score-card team-blue ${
          !isTeam0Mine ? "my-team-card" : ""
        }`}
      >
        <div className="team-score-header">
          <span className="team-badge-circle">2</span>
          <span className="team-name">
            {is1v1 ? (!isTeam0Mine ? "أنت (لاعب 2)" : "الخصم (لاعب 2)") : `الفريق 2 ${!isTeam0Mine ? "(فريقك)" : ""}`}
          </span>
        </div>
        <div className="team-score-numbers">
          <span className="current-pts">{team1Score}</span>
          <span className="target-pts">/ {targetScore}</span>
        </div>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "4px" }}>
          {team1Shkebas > 0 && (
            <span className="shkeba-mini-pill" title="شكبات الجولة الحالية">
              {team1Shkebas} شكبة 🔥
            </span>
          )}
          {safira1 > 0 && (
            <span
              className="safira-mini-pill"
              title="تصفيرتين 9 (أكل 9 ديناري مرتين)"
              style={{
                fontSize: "0.75rem",
                padding: "2px 6px",
                borderRadius: "6px",
                background: "rgba(234, 179, 8, 0.25)",
                color: "#fef08a",
                border: "1px solid rgba(234, 179, 8, 0.5)",
                fontWeight: 600,
              }}
            >
              ♦ 9: {safira1}/2 {safira1 >= 2 ? "🏆" : ""}
            </span>
          )}
        </div>
      </div>

      {onLeaveClick && (
        <button
          className="scoreboard-leave-btn"
          onClick={onLeaveClick}
          title="مغادرة اللعبة"
          aria-label="مغادرة اللعبة"
        >
          ✕
        </button>
      )}
    </header>
  );
}
