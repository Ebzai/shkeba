"use client";

import React from "react";
import type { CardId } from "@shkeba/game-engine";
import { CardComponent } from "../cards/CardComponent";
import { getCardValue } from "@shkeba/game-engine";

export interface TableCardsAreaProps {
  tableCardIds: readonly CardId[];
  selectedTableCardIds: CardId[];
  onToggleSelectCard: (cardId: CardId) => void;
  isMyTurn: boolean;
  selectedHandCardId?: CardId | null;
}

export function TableCardsArea({
  tableCardIds,
  selectedTableCardIds,
  onToggleSelectCard,
  isMyTurn,
  selectedHandCardId,
}: TableCardsAreaProps) {
  // Calculate total sum of selected table cards
  const selectedSum = selectedTableCardIds.reduce((sum, cardId) => {
    try {
      return sum + getCardValue(cardId);
    } catch {
      return sum;
    }
  }, 0);

  const handCardValue = selectedHandCardId
    ? getCardValue(selectedHandCardId)
    : null;

  return (
    <div className="table-felt-center" dir="rtl">
      <div className="table-area-header">
        <span className="table-area-title">أوراق الأرضية (الطاولة)</span>
        {tableCardIds.length > 0 && (
          <span className="table-card-count-badge">
            {tableCardIds.length} أوراق
          </span>
        )}
      </div>

      {tableCardIds.length === 0 ? (
        <div className="empty-table-prompt">
          <span className="empty-felt-icon">🂠</span>
          <span className="empty-felt-text">الأرضية فارغة</span>
          {isMyTurn && (
            <span className="empty-felt-subtext">
              اختر ورقة من يدك لرميها على الطاولة
            </span>
          )}
        </div>
      ) : (
        <div className="table-cards-grid">
          {tableCardIds.map((cardId) => {
            const isSelected = selectedTableCardIds.includes(cardId);

            return (
              <div key={cardId} className="table-card-wrapper animate-card-appear">
                <CardComponent
                  cardId={cardId}
                  isSelected={isSelected}
                  isPlayable={isMyTurn}
                  onClick={isMyTurn ? () => onToggleSelectCard(cardId) : undefined}
                  size="md"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Helper bar showing selected cards sum */}
      {selectedTableCardIds.length > 0 && (
        <div className="selected-sum-helper-pill animate-fade-in">
          <span>مجموع الأوراق المحددة: <strong>{selectedSum}</strong></span>
          {handCardValue !== null && (
            <span
              className={`sum-match-indicator ${
                selectedSum === handCardValue ? "match-success" : "match-mismatch"
              }`}
            >
              {selectedSum === handCardValue
                ? "✓ مطابق لقيمة ورقتك!"
                : `(ورقتك المختارة قيمتها: ${handCardValue})`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
