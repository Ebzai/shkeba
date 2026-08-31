"use client";

import React, { useState } from "react";
import type { GameEvent, Seat } from "@shkeba/game-engine";
import { getCardDisplayNameAr, getRelativeSeatNameAr } from "../../lib/formatters";

export interface EventLogFeedProps {
  events: GameEvent[];
  mySeat: Seat;
}

export function EventLogFeed({ events, mySeat }: EventLogFeedProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatEventMessage = (ev: GameEvent): { text: string; icon: string; isHighlight?: boolean } => {
    switch (ev.type) {
      case "CARD_PLAYED": {
        const who = getRelativeSeatNameAr(ev.seat, mySeat);
        const cardName = getCardDisplayNameAr(ev.cardId);
        return {
          text: `رمى ${who} ورقة: ${cardName}`,
          icon: "🎴",
        };
      }
      case "CARDS_CAPTURED": {
        const who = getRelativeSeatNameAr(ev.seat, mySeat);
        const playedCardName = getCardDisplayNameAr(ev.playedCardId);
        return {
          text: `التقط ${who} (${ev.capturedCardIds.length}) أوراق بواسطة ${playedCardName}`,
          icon: "📥",
        };
      }
      case "SHKEBA": {
        const who = getRelativeSeatNameAr(ev.seat, mySeat);
        return {
          text: `🔥 شكبة! مسح ${who} أوراق الطاولة بالكامل (+${ev.points} نقطة)`,
          icon: "✨",
          isHighlight: true,
        };
      }
      case "DEAL_STARTED": {
        return {
          text: `توزيع الدورة ${ev.dealNumber} في الجولة ${ev.roundNumber}`,
          icon: "🃏",
        };
      }
      case "ROUND_FINISHED": {
        const who = getRelativeSeatNameAr(ev.tableCardsGivenToSeat, mySeat);
        return {
          text: `انتهت الجولة، وحصل ${who} على الأوراق المتبقية على الأرضية`,
          icon: "🏁",
        };
      }
      case "ROUND_SCORED": {
        return {
          text: `حساب نقاط الجولة: الفريق 1 (${ev.newMatchScore[0]}) - الفريق 2 (${ev.newMatchScore[1]})`,
          icon: "📊",
          isHighlight: true,
        };
      }
      case "MATCH_FINISHED": {
        return {
          text: `انتهت المباراة! فاز الفريق ${ev.winnerTeam === 0 ? "الأول" : "الثاني"}`,
          icon: "🏆",
          isHighlight: true,
        };
      }
      default:
        return {
          text: "حركة جديدة في اللعبة",
          icon: "•",
        };
    }
  };

  return (
    <div className={`event-log-container ${isExpanded ? "log-expanded" : ""}`} dir="rtl">
      <button
        className="log-toggle-btn"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-label="سجل الحركات"
      >
        <span className="log-icon">📜</span>
        <span className="log-label">سجل الحركات</span>
        <span className="log-arrow">{isExpanded ? "▼" : "▲"}</span>
      </button>

      {isExpanded && (
        <div className="log-list">
          {events.length === 0 ? (
            <div className="log-empty">لا توجد حركات مسجلة بعد.</div>
          ) : (
            events.slice(0, 15).map((ev, idx) => {
              const info = formatEventMessage(ev);
              return (
                <div
                  key={idx}
                  className={`log-item ${info.isHighlight ? "log-item-highlight" : ""}`}
                >
                  <span className="item-icon">{info.icon}</span>
                  <span className="item-text">{info.text}</span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
