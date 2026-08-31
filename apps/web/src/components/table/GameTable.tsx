"use client";

import React, { useState, useEffect } from "react";
import type { CardId, Seat, RoundScoreBreakdown } from "@shkeba/game-engine";
import { getCardValue } from "@shkeba/game-engine";
import { useGameSocket } from "../../contexts/SocketContext";
import { Scoreboard } from "./Scoreboard";
import { PlayerSeatView } from "./PlayerSeatView";
import { TableCardsArea } from "./TableCardsArea";
import { PlayerHand } from "./PlayerHand";
import { ShkebaBanner } from "./ShkebaBanner";
import { RoundSummaryModal } from "./RoundSummaryModal";
import { MatchFinishedModal } from "./MatchFinishedModal";
import { ConnectionBanner } from "./ConnectionBanner";
import { EventLogFeed } from "./EventLogFeed";
import { EmotePicker } from "./EmotePicker";
import { GameSettingsDrawer } from "./GameSettingsDrawer";
import { CelebrationEffects } from "./CelebrationEffects";

export interface GameTableProps {
  onLeaveRoom?: () => void;
}

/**
 * Helper to compute legal capture suggestions for client-side visual assistance.
 * (Server remains strictly authoritative).
 */
function findSumCombinationsHelper(
  tableCards: readonly CardId[],
  targetSum: number
): CardId[][] {
  const results: CardId[][] = [];

  function backtrack(startIndex: number, currentSum: number, combo: CardId[]) {
    if (currentSum === targetSum) {
      if (combo.length >= 2) results.push([...combo]);
      return;
    }
    if (currentSum > targetSum) return;

    for (let i = startIndex; i < tableCards.length; i++) {
      const card = tableCards[i];
      const val = getCardValue(card);
      combo.push(card);
      backtrack(i + 1, currentSum + val, combo);
      combo.pop();
    }
  }

  backtrack(0, 0, []);
  return results;
}

export function GameTable({ onLeaveRoom }: GameTableProps) {
  const {
    playerView,
    roomDetail,
    connectionStatus,
    isPaused,
    pausedPlayerId,
    gracePeriodSeconds,
    isActionInProgress,
    shkebaCelebration,
    recentEvents,
    playCard,
    clearCelebration,
    leaveRoom,
  } = useGameSocket();

  const [selectedHandCardId, setSelectedHandCardId] = useState<CardId | null>(null);
  const [selectedTableCardIds, setSelectedTableCardIds] = useState<CardId[]>([]);
  const [isRoundSummaryOpen, setIsRoundSummaryOpen] = useState(false);

  // Automatically show round summary modal on ROUND_ENDED and close on PLAYING / MATCH_FINISHED
  useEffect(() => {
    if (!playerView) return;
    if (playerView.phase === "ROUND_ENDED" && playerView.winnerTeam === null) {
      setIsRoundSummaryOpen(true);
    } else if (playerView.phase === "PLAYING" || playerView.phase === "MATCH_FINISHED") {
      setIsRoundSummaryOpen(false);
    }
  }, [playerView?.phase, playerView?.winnerTeam]);

  if (!playerView) {
    return (
      <div className="game-table-loading" dir="rtl">
        <div className="loading-felt-spinner" />
        <p className="loading-text">جاري تحميل طاولة اللعبة والمزامنة مع الخادم...</p>
      </div>
    );
  }

  // Seating relative to current player (mySeat is always at bottom)
  const is1v1 = playerView.gameMode === "1v1";
  const mySeat = playerView.mySeat;
  const opponentSeat1v1 = ((mySeat + 1) % 2) as Seat;
  const partnerSeat = ((mySeat + 2) % 4) as Seat;
  const rightOpponentSeat = ((mySeat + 1) % 4) as Seat;
  const leftOpponentSeat = ((mySeat + 3) % 4) as Seat;

  const topSeat = is1v1 ? opponentSeat1v1 : partnerSeat;

  const handleSelectHandCard = (cardId: CardId) => {
    if (selectedHandCardId === cardId) {
      // Deselect
      setSelectedHandCardId(null);
      setSelectedTableCardIds([]);
      return;
    }

    setSelectedHandCardId(cardId);

    // Smart Capture Assistance:
    // If there is an unambiguous single legal capture on the table, pre-select it for easy 1-tap play.
    const playedValue = getCardValue(cardId);
    const matchingCards = playerView.tableCardIds.filter(
      (t) => getCardValue(t) === playedValue
    );

    if (matchingCards.length === 1) {
      // Exactly 1 matching card -> preselect it
      setSelectedTableCardIds([matchingCards[0]]);
    } else if (matchingCards.length === 0) {
      // Check for unique sum combination
      const sumCombos = findSumCombinationsHelper(
        playerView.tableCardIds,
        playedValue
      );
      if (sumCombos.length === 1) {
        setSelectedTableCardIds(sumCombos[0]);
      } else {
        setSelectedTableCardIds([]);
      }
    } else {
      // Multiple matching cards available -> let player tap which matching card to capture
      setSelectedTableCardIds([]);
    }
  };

  const handleToggleSelectTableCard = (cardId: CardId) => {
    setSelectedTableCardIds((prev) =>
      prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId]
    );
  };

  const handleClearSelection = () => {
    setSelectedTableCardIds([]);
  };

  const handlePlayCardAction = async () => {
    if (!selectedHandCardId) return;
    await playCard(selectedHandCardId, selectedTableCardIds);
    // Clear selections on submission
    setSelectedHandCardId(null);
    setSelectedTableCardIds([]);
  };

  const handleLeaveGame = async () => {
    if (confirm("هل أنت متأكد من مغادرة اللعبة؟")) {
      await leaveRoom();
      if (onLeaveRoom) onLeaveRoom();
    }
  };

  // Find latest round score breakdown if available
  const latestRoundScoredEvent = recentEvents.find(
    (e) => e.type === "ROUND_SCORED"
  ) as { breakdown: RoundScoreBreakdown } | undefined;

  return (
    <div className="game-table-screen" dir="rtl">
      {/* Floating Status & Pause Banners */}
      <ConnectionBanner
        connectionStatus={connectionStatus}
        isPaused={isPaused}
        pausedPlayerId={pausedPlayerId}
        gracePeriodSeconds={gracePeriodSeconds}
      />

      {/* Top Header Scoreboard */}
      <Scoreboard playerView={playerView} onLeaveClick={handleLeaveGame} />

      {/* Green Felt Table Surface */}
      <main className={`felt-table-surface ${is1v1 ? "felt-table-surface-1v1" : ""}`}>
        {/* Top Player (Opponent in 1v1, Partner in 2v2) */}
        <div className="table-seat-wrapper table-seat-top">
          <PlayerSeatView
            seat={topSeat}
            playerView={playerView}
            roomDetail={roomDetail}
            position="top"
          />
        </div>

        {/* Middle Row: Left Opponent - Felt Center - Right Opponent */}
        <div className="table-middle-row">
          {!is1v1 && (
            <div className="table-seat-wrapper table-seat-left">
              <PlayerSeatView
                seat={leftOpponentSeat}
                playerView={playerView}
                roomDetail={roomDetail}
                position="left"
              />
            </div>
          )}

          <div className="table-center-container">
            <TableCardsArea
              tableCardIds={playerView.tableCardIds}
              selectedTableCardIds={selectedTableCardIds}
              onToggleSelectCard={handleToggleSelectTableCard}
              isMyTurn={playerView.isMyTurn}
              selectedHandCardId={selectedHandCardId}
            />
          </div>

          {!is1v1 && (
            <div className="table-seat-wrapper table-seat-right">
              <PlayerSeatView
                seat={rightOpponentSeat}
                playerView={playerView}
                roomDetail={roomDetail}
                position="right"
              />
            </div>
          )}
        </div>

        {/* Bottom Section: Local Player Seat Meta + Hand Cards + Action Controls */}
        <div className="table-bottom-section">
          <div className="my-seat-badge-row">
            <PlayerSeatView
              seat={mySeat}
              playerView={playerView}
              roomDetail={roomDetail}
              position="bottom"
            />
          </div>

          <PlayerHand
            myHand={playerView.myHand}
            selectedHandCardId={selectedHandCardId}
            onSelectHandCard={handleSelectHandCard}
            selectedTableCardIds={selectedTableCardIds}
            isMyTurn={playerView.isMyTurn}
            isActionInProgress={isActionInProgress}
            onPlayCard={handlePlayCardAction}
            onClearSelection={handleClearSelection}
          />
        </div>
      </main>

      {/* Footer Utilities */}
      <footer className="game-table-footer">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <EmotePicker />
          <GameSettingsDrawer />
        </div>

        <EventLogFeed events={recentEvents} mySeat={playerView.mySeat} />

        {latestRoundScoredEvent && (
          <button
            className="round-score-sheet-btn"
            onClick={() => setIsRoundSummaryOpen(true)}
          >
            📊 كشف نقاط آخر جولة
          </button>
        )}
      </footer>

      {/* Canvas Particle Celebrations */}
      <CelebrationEffects
        active={shkebaCelebration !== null || playerView.winnerTeam !== null}
        type={shkebaCelebration !== null ? "shkeba" : "victory"}
      />

      {/* Popups & Modals */}
      <ShkebaBanner
        shkebaInfo={shkebaCelebration}
        mySeat={playerView.mySeat}
        onDismiss={clearCelebration}
      />

      <RoundSummaryModal
        isOpen={isRoundSummaryOpen}
        breakdown={latestRoundScoredEvent?.breakdown ?? null}
        onClose={() => setIsRoundSummaryOpen(false)}
      />

      <MatchFinishedModal
        isOpen={playerView.phase === "MATCH_FINISHED" || playerView.winnerTeam !== null}
        winnerTeam={playerView.winnerTeam}
        myTeam={playerView.myTeam}
        finalScore={playerView.matchScoreByTeam}
        targetScore={playerView.targetScore}
        gameMode={playerView.gameMode}
        nineDinariCountByTeam={playerView.nineDinariCountByTeam}
        onReturnToLobby={handleLeaveGame}
      />
    </div>
  );
}
