"use client";

import React from "react";
import { Modal } from "../ui/Modal";
import type { PlayerView } from "@shkeba/game-engine";

interface DetailedScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerView: PlayerView | null;
}

export function DetailedScoreModal({
  isOpen,
  onClose,
  playerView,
}: DetailedScoreModalProps) {
  if (!playerView) return null;

  const is1v1 = playerView.gameMode === "1v1";
  const score0 = playerView.matchScoreByTeam[0] || 0;
  const score1 = playerView.matchScoreByTeam[1] || 0;
  const target = playerView.targetScore || 61;

  const safira0 = playerView.nineDinariCountByTeam?.[0] || 0;
  const safira1 = playerView.nineDinariCountByTeam?.[1] || 0;

  // Compute total captured cards count per team
  const team0Cards =
    (playerView.capturedCountsBySeat[0] || 0) +
    (playerView.capturedCountsBySeat[2] || 0);
  const team1Cards =
    (playerView.capturedCountsBySeat[1] || 0) +
    (playerView.capturedCountsBySeat[3] || 0);

  // Count shkebas this round per team
  const team0Shkebas = playerView.shkebasInCurrentRound.filter(
    (s) => s.team === 0
  ).length;
  const team1Shkebas = playerView.shkebasInCurrentRound.filter(
    (s) => s.team === 1
  ).length;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="📊 تفاصيل النقاط ولوحة النتائج">
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Match Score Summary Header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            background: "rgba(15, 23, 42, 0.6)",
            padding: "12px 16px",
            borderRadius: "12px",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            textAlign: "center",
          }}
        >
          <div>
            <div style={{ fontSize: "0.85rem", color: "#60a5fa", fontWeight: 700 }}>
              {is1v1 ? "اللاعب الأول (مقعد 0)" : "الفريق الأول (مقعد 0 و 2)"}
            </div>
            <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#f8fafc" }}>
              {score0}
            </div>
          </div>

          <div style={{ padding: "0 10px", color: "#94a3b8", fontSize: "0.85rem" }}>
            <div style={{ fontWeight: 600 }}>الهدف</div>
            <div style={{ color: "#d4af37", fontWeight: 800 }}>{target}</div>
          </div>

          <div>
            <div style={{ fontSize: "0.85rem", color: "#f87171", fontWeight: 700 }}>
              {is1v1 ? "اللاعب الثاني (مقعد 1)" : "الفريق الثاني (مقعد 1 و 3)"}
            </div>
            <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#f8fafc" }}>
              {score1}
            </div>
          </div>
        </div>

        {/* Current Round Live Indicators */}
        <div style={{ marginTop: "4px" }}>
          <div
            style={{
              fontSize: "0.9rem",
              fontWeight: 700,
              color: "#fbbf24",
              marginBottom: "8px",
            }}
          >
            حالة الجولة الحالية (الجولة #{playerView.roundNumber} - التوزيع #{playerView.dealNumber})
          </div>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.88rem",
              background: "rgba(30, 41, 59, 0.4)",
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <thead>
              <tr style={{ background: "rgba(15, 23, 42, 0.8)", color: "#cbd5e1" }}>
                <th style={{ padding: "8px 12px", textAlign: "right" }}>البند والقانون</th>
                <th style={{ padding: "8px 12px", textAlign: "center", color: "#60a5fa" }}>
                  {is1v1 ? "اللاعب الأول" : "الفريق الأول"}
                </th>
                <th style={{ padding: "8px 12px", textAlign: "center", color: "#f87171" }}>
                  {is1v1 ? "اللاعب الثاني" : "الفريق الثاني"}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                <td style={{ padding: "8px 12px", fontWeight: 600 }}>
                  الأوراق المقبوضة (كارطة &gt; 20)
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700 }}>
                  {team0Cards} ورقة
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700 }}>
                  {team1Cards} ورقة
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                <td style={{ padding: "8px 12px", fontWeight: 600 }}>
                  شكبات الجولة الحالية (قيمة الكرت 1-10)
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "#fbbf24" }}>
                  {team0Shkebas} 🔥
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "#fbbf24" }}>
                  {team1Shkebas} 🔥
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                <td style={{ padding: "8px 12px", fontWeight: 600 }}>
                  تصفيرتين 9 (9♦ مرتان = فوز فوري)
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "#fef08a" }}>
                  {safira0} / 2
                </td>
                <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "#fef08a" }}>
                  {safira1} / 2
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Libyan Scoring Guide Notes */}
        <div
          style={{
            background: "rgba(212, 175, 55, 0.08)",
            border: "1px solid rgba(212, 175, 55, 0.2)",
            borderRadius: "8px",
            padding: "10px 14px",
            fontSize: "0.82rem",
            color: "#e2e8f0",
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 700, color: "#d4af37", marginBottom: "4px" }}>
            📌 بنود احتساب النقاط عند نهاية الجولة:
          </div>
          <div>• <strong>تصفيرتين 9:</strong> أكل 9 ديناري (السفيرة) مرتين في المباراة يحسم الفوز فوراً بالمباراة كاملة.</div>
          <div>• <strong>كارطة (Carta):</strong> الفريق الذي يجمع أكثر من 20 ورقة ينال 1 نقطة (التعادل 20-20 = باجي 0).</div>
          <div>• <strong>ديناري (Dinari):</strong> الفريق الذي يجمع أكثر من 5 كروت ديناري ينال 1 نقطة (التعادل 5-5 = باجي 0).</div>
          <div>• <strong>السبعة الحية (Sette Bello):</strong> حائز 7 ديناري ينال 1 نقطة.</div>
          <div>• <strong>البرميلة (Barmeela):</strong> الفريق الحائز على 3-4 سبعات (أو 3-4 ستات عند تعادل 2-2) ينال 1 نقطة.</div>
          <div>• <strong>الشكبة:</strong> مسح جميع أوراق الطاولة بالأكل يمنح نقاطاً بقيمة الكرت الملعوب (1-10).</div>
          <div>• <strong>قواعد الديناري الاستثنائية:</strong> 8 ديناري = 10 نقاط وإلغاء شكبات الخصم، 9 ديناري = تصفير نقاط الخصم، 10 ديناري = فوز فوري.</div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={onClose}
          style={{ width: "100%", padding: "10px", marginTop: "4px" }}
        >
          إغلاق
        </button>
      </div>
    </Modal>
  );
}
