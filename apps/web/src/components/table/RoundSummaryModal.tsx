"use client";

import React, { useState, useEffect } from "react";
import type { RoundScoreBreakdown } from "@shkeba/game-engine";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export interface RoundSummaryModalProps {
  isOpen: boolean;
  breakdown: RoundScoreBreakdown | null;
  onClose: () => void;
}

export function RoundSummaryModal({
  isOpen,
  breakdown,
  onClose,
}: RoundSummaryModalProps) {
  const [countdown, setCountdown] = useState(50);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(50);
      return;
    }

    setCountdown(50);
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!breakdown) return null;

  const { team0, team1, roundNumber } = breakdown;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`نتائج الجولة رقم ${roundNumber}`}
      size="lg"
      footer={
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
          <div
            className="round-transition-countdown-pill"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "9999px",
              background: "rgba(212, 175, 55, 0.15)",
              border: "1px solid rgba(212, 175, 55, 0.4)",
              color: "#f5c754",
              fontWeight: 700,
              fontSize: "0.92rem",
            }}
          >
            <span>⏳</span>
            <span>
              الجولة القادمة تبدأ تلقائياً خلال <strong>{countdown}</strong> ثانية
            </span>
          </div>
          <Button variant="outline" onClick={onClose} className="w-full">
            إخفاء مؤقت ومعاينة الطاولة 🎴
          </Button>
        </div>
      }
    >
      <div className="round-score-breakdown" dir="rtl">
        <table className="score-breakdown-table">
          <thead>
            <tr>
              <th>بند الحساب</th>
              <th className="team-col team-0-header">الفريق 1 (أخضر)</th>
              <th className="team-col team-1-header">الفريق 2 (أزرق)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>الكارطة (عدد الأوراق)</strong>
                <span className="sub-desc">أكثر من 20 ورقة = 1 نقطة</span>
              </td>
              <td>
                <span className="count-tag">{team0.cardsCount} ورقة</span>
                {team0.cardsPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
              <td>
                <span className="count-tag">{team1.cardsCount} ورقة</span>
                {team1.cardsPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
            </tr>

            <tr>
              <td>
                <strong>الديناري</strong>
                <span className="sub-desc">أكثر من 5 ديناري = 1 نقطة</span>
              </td>
              <td>
                <span className="count-tag">{team0.dinariCount} ديناري</span>
                {team0.dinariPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
              <td>
                <span className="count-tag">{team1.dinariCount} ديناري</span>
                {team1.dinariPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
            </tr>

            <tr>
              <td>
                <strong>السبعة الحية (ديناري 7) 🌟</strong>
                <span className="sub-desc">حيازة ورقة 7 ديناري = 1 نقطة</span>
              </td>
              <td>
                {team0.hasSevenDinari ? (
                  <span className="pts-tag highlight-gold">نعم (+1)</span>
                ) : (
                  <span className="text-muted">لا</span>
                )}
              </td>
              <td>
                {team1.hasSevenDinari ? (
                  <span className="pts-tag highlight-gold">نعم (+1)</span>
                ) : (
                  <span className="text-muted">لا</span>
                )}
              </td>
            </tr>

            <tr>
              <td>
                <strong>البرميلة (أكثر السبعات)</strong>
                <span className="sub-desc">3-4 سبعات (أو 3-4 ستات عند تعادل 2-2) = 1 نقطة</span>
              </td>
              <td>
                <span className="count-tag">{team0.sevensCount} سبعات</span>
                {team0.barmeelaPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
              <td>
                <span className="count-tag">{team1.sevensCount} سبعات</span>
                {team1.barmeelaPoint > 0 && <span className="pts-tag">+1</span>}
              </td>
            </tr>

            {(team0.dinari8Bonus > 0 || team1.dinari8Bonus > 0) && (
              <tr>
                <td>
                  <strong>8 ديناري (10 نقاط) 🌟</strong>
                  <span className="sub-desc">جمع 8 كروت ديناري = 10 نقاط وإلغاء شكبات ونقاط الخصم بالكامل</span>
                </td>
                <td>{team0.dinari8Bonus > 0 ? <span className="pts-tag highlight-gold">+{team0.dinari8Bonus}</span> : "-"}</td>
                <td>{team1.dinari8Bonus > 0 ? <span className="pts-tag highlight-gold">+{team1.dinari8Bonus}</span> : "-"}</td>
              </tr>
            )}

            <tr>
              <td>
                <strong>الشكبات المحققة في الجولة</strong>
                <span className="sub-desc">مجموع قيم كروت الشكبة (1-10)</span>
              </td>
              <td>
                <span className="count-tag">{team0.shkebasCount} شكبة</span>
                {team0.shkebasPoints > 0 && (
                  <span className="pts-tag">+{team0.shkebasPoints}</span>
                )}
              </td>
              <td>
                <span className="count-tag">{team1.shkebasCount} شكبة</span>
                {team1.shkebasPoints > 0 && (
                  <span className="pts-tag">+{team1.shkebasPoints}</span>
                )}
              </td>
            </tr>

            <tr className="total-row">
              <td>
                <strong>مجموع نقاط الجولة:</strong>
              </td>
              <td className="total-pts-cell team-0-total">
                +{team0.totalRoundPoints} نقطة
              </td>
              <td className="total-pts-cell team-1-total">
                +{team1.totalRoundPoints} نقطة
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
