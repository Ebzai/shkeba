"use client";

import React, { useEffect } from "react";
import type { CardId, Seat } from "@shkeba/game-engine";
import { CardComponent } from "../cards/CardComponent";
import { getRelativeSeatNameAr } from "../../lib/formatters";

export interface ShkebaBannerProps {
  shkebaInfo: { seat: Seat; cardId: CardId; points: number } | null;
  mySeat: Seat;
  onDismiss: () => void;
}

export function ShkebaBanner({
  shkebaInfo,
  mySeat,
  onDismiss,
}: ShkebaBannerProps) {
  useEffect(() => {
    if (!shkebaInfo) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 4500);
    return () => clearTimeout(timer);
  }, [shkebaInfo, onDismiss]);

  if (!shkebaInfo) return null;

  const playerLabel = getRelativeSeatNameAr(shkebaInfo.seat, mySeat);
  const teamNumber = shkebaInfo.seat % 2 === 0 ? 0 : 1;
  const isMyTeam = shkebaInfo.seat % 2 === mySeat % 2;

  return (
    <div className="shkeba-celebration-overlay" onClick={onDismiss} dir="rtl">
      <div className="shkeba-celebration-box animate-shkeba-burst">
        <div className="shkeba-title-banner">
          <span className="shkeba-star">✨</span>
          <h1 className="shkeba-huge-text">شـــكـــبـــة !</h1>
          <span className="shkeba-star">✨</span>
        </div>

        <p className="shkeba-subtitle">
          قام <strong>{playerLabel}</strong> بمسح جميع أوراق الطاولة!
        </p>

        <div className="shkeba-card-preview">
          <CardComponent cardId={shkebaInfo.cardId} size="lg" />
        </div>

        <div
          className={`shkeba-score-award ${
            isMyTeam ? "award-my-team" : "award-opponents"
          }`}
        >
          <span>+{shkebaInfo.points} نقطة لـ {teamNumber === 0 ? "الفريق 1 (أخضر)" : "الفريق 2 (أزرق)"}</span>
        </div>

        <span className="shkeba-dismiss-hint">انقر في أي مكان للإغلاق</span>
      </div>
    </div>
  );
}
