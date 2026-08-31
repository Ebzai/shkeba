"use client";

import React from "react";
import type { Team } from "@shkeba/game-engine";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export interface MatchFinishedModalProps {
  isOpen: boolean;
  winnerTeam: Team | null;
  myTeam: Team;
  finalScore: { 0: number; 1: number };
  targetScore: number;
  gameMode?: "1v1" | "2v2";
  nineDinariCountByTeam?: { 0: number; 1: number };
  onReturnToLobby: () => void;
}

export function MatchFinishedModal({
  isOpen,
  winnerTeam,
  myTeam,
  finalScore,
  targetScore,
  gameMode = "2v2",
  nineDinariCountByTeam,
  onReturnToLobby,
}: MatchFinishedModalProps) {
  if (!isOpen || winnerTeam === null) return null;

  const isMyTeamWinner = winnerTeam === myTeam;
  const is1v1 = gameMode === "1v1";
  const isTwoSafiraWin =
    nineDinariCountByTeam &&
    winnerTeam !== null &&
    (nineDinariCountByTeam[winnerTeam] || 0) >= 2;

  const winnerTitle = is1v1
    ? (winnerTeam === 0 ? "اللاعب 1" : "اللاعب 2")
    : (winnerTeam === 0 ? "الفريق 1 (أخضر)" : "الفريق 2 (أزرق)");

  return (
    <Modal
      isOpen={isOpen}
      onClose={onReturnToLobby}
      title="نهاية المباراة"
      size="md"
      footer={
        <Button variant="gold" size="lg" onClick={onReturnToLobby} className="w-full">
          العودة إلى الردهة 🚪
        </Button>
      }
    >
      <div className="match-finished-content" dir="rtl">
        <div className="trophy-display">
          <span className="trophy-icon">🏆</span>
        </div>

        <h2
          className={`winner-announcement ${
            isMyTeamWinner ? "text-success" : "text-danger"
          }`}
        >
          {isMyTeamWinner
            ? (is1v1 ? "مبروك! فزت بالمباراة 🎉" : "مبروك! فاز فريقك بالمباراة 🎉")
            : `فاز ${winnerTitle} بالمباراة`}
        </h2>

        {isTwoSafiraWin ? (
          <div
            style={{
              margin: "12px 0",
              padding: "10px 16px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, rgba(234, 179, 8, 0.25), rgba(202, 138, 4, 0.35))",
              border: "1px solid rgba(234, 179, 8, 0.6)",
              color: "#fef08a",
              fontWeight: 700,
              fontSize: "1rem",
              textAlign: "center",
            }}
          >
            ♦ فوز فوري كاسح بقاعدة تصفيرتين 9 (أكل 9♦ مرتين)! 🌟
          </div>
        ) : (
          <p className="final-target-notice">
            الهدف المطلوب للوصول: {targetScore} نقطة
          </p>
        )}

        <div className="final-score-cards-row">
          <div
            className={`final-score-box team-0-box ${
              winnerTeam === 0 ? "box-winner" : ""
            }`}
          >
            <span className="box-team-name">{is1v1 ? "اللاعب 1" : "الفريق 1 (أخضر)"}</span>
            <span className="box-score-val">{finalScore[0]}</span>
            {winnerTeam === 0 && <span className="winner-tag">البطل 🥇</span>}
          </div>

          <span className="score-vs">مقابل</span>

          <div
            className={`final-score-box team-1-box ${
              winnerTeam === 1 ? "box-winner" : ""
            }`}
          >
            <span className="box-team-name">{is1v1 ? "اللاعب 2" : "الفريق 2 (أزرق)"}</span>
            <span className="box-score-val">{finalScore[1]}</span>
            {winnerTeam === 1 && <span className="winner-tag">البطل 🥇</span>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
