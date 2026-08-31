"use client";

import React from "react";
import type { CardId } from "@shkeba/game-engine";
import { CardComponent } from "../cards/CardComponent";
import { Button } from "../ui/Button";

export interface PlayerHandProps {
  myHand: readonly CardId[];
  selectedHandCardId: CardId | null;
  onSelectHandCard: (cardId: CardId) => void;
  selectedTableCardIds: CardId[];
  isMyTurn: boolean;
  isActionInProgress: boolean;
  onPlayCard: () => void;
  onClearSelection: () => void;
}

export function PlayerHand({
  myHand,
  selectedHandCardId,
  onSelectHandCard,
  selectedTableCardIds,
  isMyTurn,
  isActionInProgress,
  onPlayCard,
  onClearSelection,
}: PlayerHandProps) {
  const isCapture = selectedTableCardIds.length > 0;
  const canPlay = isMyTurn && selectedHandCardId !== null && !isActionInProgress;

  const handleCardClick = (cardId: CardId) => {
    if (!isMyTurn || isActionInProgress) return;

    if (selectedHandCardId === cardId) {
      // If tapping already selected card and ready to play, submit action
      onPlayCard();
    } else {
      onSelectHandCard(cardId);
    }
  };

  return (
    <div className="player-hand-container" dir="rtl">
      {/* Turn Banner / Action Helper */}
      <div className="hand-action-banner">
        {isMyTurn ? (
          <div className="turn-active-prompt animate-bounce-subtle">
            <span className="turn-badge">دورك الآن!</span>
            <span className="turn-instruction">
              {!selectedHandCardId
                ? "اختر ورقة من يدك للعب"
                : isCapture
                ? `جاهز لالتقاط (${selectedTableCardIds.length}) أوراق من الأرضية`
                : "جاهز لرمي الورقة على الأرضية (أو حدد أوراقاً من الأرضية لأخذها)"}
            </span>
          </div>
        ) : (
          <div className="turn-waiting-prompt">
            <span>في انتظار دورك...</span>
          </div>
        )}
      </div>

      {/* Hand Cards Cluster */}
      <div className="hand-cards-row">
        {myHand.map((cardId, index) => {
          const isSelected = selectedHandCardId === cardId;
          const totalCards = myHand.length;
          const rotateDeg = (index - (totalCards - 1) / 2) * 5;
          // Apply negative margin for overlap if many cards, to prevent breaking small screens
          const overlapMargin = totalCards > 3 ? "clamp(-20px, -4vw, -8px)" : "0px";

          return (
            <div
              key={cardId}
              className={`hand-card-wrapper ${
                isSelected ? "hand-card-elevated" : ""
              }`}
              style={{
                transform: `rotate(${rotateDeg}deg) translateY(${
                  isSelected ? "clamp(-22px, -2.5vh, -14px)" : "0px"
                })`,
                marginRight: index > 0 ? overlapMargin : "0px",
              }}
            >
              <CardComponent
                cardId={cardId}
                isSelected={isSelected}
                isPlayable={isMyTurn && !isActionInProgress}
                isDisabled={isActionInProgress}
                onClick={() => handleCardClick(cardId)}
                size="lg"
              />
            </div>
          );
        })}
      </div>

      {/* Action Controls Bar */}
      {isMyTurn && selectedHandCardId && (
        <div className="hand-action-controls animate-slide-up">
          <Button
            variant={isCapture ? "primary" : "gold"}
            size="lg"
            disabled={!canPlay}
            isLoading={isActionInProgress}
            onClick={onPlayCard}
            className="play-action-main-btn"
          >
            {isCapture
              ? `التقاط الأوراق (${selectedTableCardIds.length}) 📥`
              : "رمي على الطاولة 📤"}
          </Button>

          {selectedTableCardIds.length > 0 && (
            <Button
              variant="outline"
              size="md"
              onClick={onClearSelection}
              disabled={isActionInProgress}
            >
              إلغاء التحديد ✕
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
