"use client";

import React, { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useGameSocket } from "../../../contexts/SocketContext";
import { useAuth } from "../../../contexts/AuthContext";
import { SeatSlot } from "../../../components/lobby/SeatSlot";
import { RoomShareBanner } from "../../../components/lobby/RoomShareBanner";
import { LobbyControls } from "../../../components/lobby/LobbyControls";
import { UserProfileBadge } from "../../../components/auth/UserProfileBadge";
import type { SeatNumber } from "@shkeba/protocol";

export default function LobbyPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const resolvedParams = use(params);
  const roomCode = resolvedParams.roomCode.toUpperCase();
  const router = useRouter();

  const { user } = useAuth();
  const {
    roomDetail,
    playerView,
    connectionStatus,
    lastError,
    joinRoom,
    leaveRoom,
    startMatch,
  } = useGameSocket();

  // If match starts or player view is present, navigate to game screen
  useEffect(() => {
    if (playerView || roomDetail?.status === "in_match") {
      router.push(`/game/${roomCode}`);
    }
  }, [playerView, roomDetail, roomCode, router]);

  // If socket connected and not currently in this room, auto join
  useEffect(() => {
    if (connectionStatus === "connected" && user) {
      if (!roomDetail || roomDetail.roomCode !== roomCode) {
        joinRoom(roomCode);
      }
    }
  }, [connectionStatus, user, roomDetail, roomCode, joinRoom]);

  // If joining failed due to invalid or full room, redirect to home
  useEffect(() => {
    if (
      lastError &&
      (lastError.code === "ROOM_NOT_FOUND" ||
        lastError.code === "ROOM_FULL" ||
        lastError.code === "MATCH_ALREADY_STARTED")
    ) {
      const timer = setTimeout(() => {
        router.push("/");
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [lastError, router]);

  const [isStarting, setIsStarting] = React.useState(false);
  const [isLeaving, setIsLeaving] = React.useState(false);

  const handleLeave = async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    try {
      await leaveRoom();
    } finally {
      router.push("/");
    }
  };

  const handleStart = async () => {
    if (isStarting) return;
    setIsStarting(true);
    try {
      await startMatch();
    } finally {
      setTimeout(() => setIsStarting(false), 2500);
    }
  };

  const players = roomDetail?.players || [];
  const isHost =
    Boolean(roomDetail?.hostPlayerId && user?.id && roomDetail.hostPlayerId === user.id) ||
    Boolean(user?.id && players.some((p) => p.playerId === user.id && p.isHost)) ||
    Boolean(user?.id && players.find((p) => p.seat === 0)?.playerId === user.id);
  const playerCount = players.length;
  const is1v1 = roomDetail?.gameMode === "1v1";
  const maxPlayers = is1v1 ? 2 : 4;
  const seatsToRender = is1v1 ? [0, 1] : [0, 1, 2, 3];

  return (
    <div className="lobby-container" dir="rtl">
      {/* Top Bar */}
      <header className="lobby-header">
        <div className="lobby-title-cluster">
          <button className="back-btn" onClick={handleLeave} title="رجوع للرئيسية">
            ← خروج
          </button>
          <div>
            <h1 className="lobby-title">ردهة انتظار اللاعبين</h1>
            <span className="lobby-subtitle">
              {is1v1 ? "غرفة الشكبة 1 ضد 1 (لاعبان - رأس لرأس)" : "غرفة الشكبة 2 ضد 2 (4 لاعبين - فرق)"}
            </span>
          </div>
        </div>
        <UserProfileBadge />
      </header>

      {/* Main Content */}
      <main className="lobby-main">
        {/* Room Code & Share Banner */}
        <RoomShareBanner
          roomCode={roomCode}
          playerCount={playerCount}
          maxPlayers={maxPlayers}
        />

        {/* Seats Grid */}
        <section className="seats-grid-section">
          <h2 className="seats-section-heading">
            {is1v1 ? "المواجهة المباشرة (لاعب ضد لاعب)" : "تشكيلة المقاعد والفرق (فريق 1 ضد فريق 2)"}
          </h2>
          <div className={`seats-grid ${is1v1 ? "seats-grid-1v1" : ""}`}>
            {seatsToRender.map((seatIdx) => {
              const seatNum = seatIdx as SeatNumber;
              const player = players.find((p) => p.seat === seatNum);
              const isMe = player?.playerId === user?.id;

              return (
                <SeatSlot
                  key={seatNum}
                  seatNumber={seatNum}
                  player={player}
                  isCurrentPlayer={isMe}
                />
              );
            })}
          </div>
        </section>

        {/* Action Controls */}
        <LobbyControls
          isHost={isHost}
          playerCount={playerCount}
          requiredPlayers={maxPlayers}
          onStartMatch={handleStart}
          onLeaveRoom={handleLeave}
          isLoading={isStarting}
        />
      </main>
    </div>
  );
}
