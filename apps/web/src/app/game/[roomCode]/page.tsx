"use client";

import React, { useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useGameSocket } from "../../../contexts/SocketContext";
import { useAuth } from "../../../contexts/AuthContext";
import { GameTable } from "../../../components/table/GameTable";

export default function GamePage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const resolvedParams = use(params);
  const roomCode = resolvedParams.roomCode.toUpperCase();
  const router = useRouter();

  const { user } = useAuth();
  const { playerView, roomDetail, connectionStatus, joinRoom } = useGameSocket();

  // If disconnected or not loaded yet, try to join room
  useEffect(() => {
    if (connectionStatus === "connected" && user && !playerView) {
      if (!roomDetail || roomDetail.roomCode !== roomCode) {
        joinRoom(roomCode);
      }
    }
  }, [connectionStatus, user, playerView, roomDetail, roomCode, joinRoom]);

  // If match reverted to lobby, redirect to lobby
  useEffect(() => {
    if (roomDetail && roomDetail.status === "lobby" && !playerView) {
      router.push(`/lobby/${roomCode}`);
    }
  }, [roomDetail, playerView, roomCode, router]);

  const handleLeaveGame = () => {
    router.push("/");
  };

  return (
    <div className="game-page-wrapper">
      <GameTable onLeaveRoom={handleLeaveGame} />
    </div>
  );
}
