"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { type Socket } from "socket.io-client";
import {
  SOCKET_EVENTS,
  type RoomDetailDTO,
  type ProtocolErrorDTO,
  type EmoteReceivedDTO,
} from "@shkeba/protocol";
import type { PlayerView, GameEvent, CardId, Seat } from "@shkeba/game-engine";
import { createGameSocket } from "../lib/socket";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { ERROR_MESSAGES_AR } from "../lib/constants";
import { soundEngine } from "../lib/audio/sound-engine";

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

export interface ActiveEmote {
  seat: Seat;
  username: string;
  emote: string;
  timestamp: number;
}

export interface SocketContextType {
  socket: Socket | null;
  connectionStatus: ConnectionStatus;
  roomDetail: RoomDetailDTO | null;
  playerView: PlayerView | null;
  recentEvents: GameEvent[];
  lastError: ProtocolErrorDTO | null;
  isPaused: boolean;
  pausedPlayerId: string | null;
  gracePeriodSeconds: number | null;
  isActionInProgress: boolean;
  shkebaCelebration: { seat: Seat; cardId: CardId; points: number } | null;
  activeEmotes: Record<number, ActiveEmote>;
  createRoom: (gameMode?: "1v1" | "2v2", customUsername?: string) => Promise<void>;
  joinRoom: (roomCode: string, customUsername?: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  startMatch: () => Promise<void>;
  playCard: (cardId: CardId, selectedTableCardIds: CardId[]) => Promise<void>;
  sendEmote: (emote: string) => Promise<void>;
  clearCelebration: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [socket, setSocket] = useState<Socket | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");
  const [roomDetail, setRoomDetail] = useState<RoomDetailDTO | null>(null);
  const [playerView, setPlayerView] = useState<PlayerView | null>(null);
  const [recentEvents, setRecentEvents] = useState<GameEvent[]>([]);
  const [lastError, setLastError] = useState<ProtocolErrorDTO | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [pausedPlayerId, setPausedPlayerId] = useState<string | null>(null);
  const [gracePeriodSeconds, setGracePeriodSeconds] = useState<number | null>(
    null
  );
  const [isActionInProgress, setIsActionInProgress] = useState<boolean>(false);
  const [shkebaCelebration, setShkebaCelebration] = useState<{
    seat: Seat;
    cardId: CardId;
    points: number;
  } | null>(null);
  const [activeEmotes, setActiveEmotes] = useState<Record<number, ActiveEmote>>({});

  const socketRef = useRef<Socket | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const prevIsMyTurnRef = useRef<boolean>(false);

  // Initialize and connect socket whenever auth token changes
  useEffect(() => {
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnectionStatus("disconnected");
      }
      return;
    }

    setConnectionStatus("connecting");
    const newSocket = createGameSocket(token, user.username);
    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on("connect", () => {
      setConnectionStatus("connected");
      setLastError(null);
    });

    newSocket.on("disconnect", (reason) => {
      setConnectionStatus("disconnected");
      if (reason === "io server disconnect") {
        newSocket.connect();
      }
    });

    newSocket.on("connect_error", (err) => {
      setConnectionStatus("error");
      const errMsg = err.message || "فشل الاتصال بخادم اللعبة";
      setLastError({
        code: "INTERNAL_ERROR",
        message: errMsg,
        timestamp: new Date().toISOString(),
      });
    });

    newSocket.on("reconnect_attempt", () => {
      setConnectionStatus("reconnecting");
    });

    newSocket.on("reconnect", () => {
      setConnectionStatus("connected");
      setIsActionInProgress(false);
      showToast("تمت استعادة الاتصال بنجاح", "success");
    });

    // ---------------- SERVER EVENTS LISTENERS ----------------

    newSocket.on(SOCKET_EVENTS.SERVER.ROOM_UPDATED, (detail: RoomDetailDTO) => {
      setRoomDetail(detail);
      if (detail.status === "in_match" || detail.status === "lobby") {
        setIsPaused(false);
      }
    });

    newSocket.on(SOCKET_EVENTS.SERVER.ROOM_LEFT, () => {
      setRoomDetail(null);
      setPlayerView(null);
      setRecentEvents([]);
      setIsPaused(false);
      setIsActionInProgress(false);
    });

    newSocket.on(SOCKET_EVENTS.SERVER.MATCH_STARTED, () => {
      soundEngine.playCardDealSound();
      showToast("بدأت المباراة! حظاً موفقاً للجميع 🃏", "info");
    });

    newSocket.on(
      SOCKET_EVENTS.SERVER.GAME_VIEW_UPDATED,
      (view: PlayerView) => {
        // Trigger turn alert sound when turn becomes active
        if (view.isMyTurn && !prevIsMyTurnRef.current) {
          soundEngine.playTurnAlertSound();
        }
        prevIsMyTurnRef.current = view.isMyTurn;

        setPlayerView(view);
        setIsActionInProgress(false);

        if (view.phase === "MATCH_FINISHED") {
          soundEngine.playVictorySound();
        }
      }
    );

    newSocket.on(SOCKET_EVENTS.SERVER.GAME_EVENTS, (events: GameEvent[]) => {
      setRecentEvents((prev) => [...events.slice(-10), ...prev].slice(0, 30));

      // Process game event audio & celebration triggers
      for (const ev of events) {
        if (ev.type === "SHKEBA") {
          soundEngine.playShkebaCelebrationSound();
          setShkebaCelebration({
            seat: ev.seat,
            cardId: ev.cardId,
            points: ev.points,
          });
          showToast(`شكبة! 🔥 نقطة إضافية للفريق ${ev.team === 0 ? "الأول" : "الثاني"}`, "success", 5000);
        } else if (ev.type === "CARDS_CAPTURED") {
          soundEngine.playCardCaptureSound();
        } else if (ev.type === "CARD_PLAYED") {
          soundEngine.playCardDropSound();
        } else if (ev.type === "DEAL_STARTED") {
          soundEngine.playCardDealSound();
        }
      }
    });

    newSocket.on(SOCKET_EVENTS.SERVER.CHAT_EMOTE_RECEIVED, (dto: EmoteReceivedDTO) => {
      soundEngine.playEmotePopSound();
      setActiveEmotes((prev) => ({
        ...prev,
        [dto.seat]: {
          seat: dto.seat as Seat,
          username: dto.username,
          emote: dto.emote,
          timestamp: Date.now(),
        },
      }));

      // Automatically clear speech bubble after 3.5 seconds
      setTimeout(() => {
        setActiveEmotes((prev) => {
          if (!prev[dto.seat] || Date.now() - prev[dto.seat].timestamp < 3400) {
            return prev;
          }
          const next = { ...prev };
          delete next[dto.seat];
          return next;
        });
      }, 3500);
    });

    newSocket.on(SOCKET_EVENTS.SERVER.GAME_ERROR, (err: ProtocolErrorDTO) => {
      setLastError(err);
      setIsActionInProgress(false);
      const friendlyMsg =
        ERROR_MESSAGES_AR[err.code] ||
        (typeof err.message === "string" &&
        !err.message.includes("Error:") &&
        !err.message.includes("at ") &&
        !err.message.includes("JWT") &&
        !err.message.includes("sql")
          ? err.message
          : "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً.");
      showToast(friendlyMsg, "error", 4500);
    });

    newSocket.on(
      SOCKET_EVENTS.SERVER.MATCH_PAUSED,
      (data: { roomId: string; disconnectedPlayerId: string; gracePeriodMs: number }) => {
        setIsPaused(true);
        setPausedPlayerId(data.disconnectedPlayerId);
        const seconds = Math.floor(data.gracePeriodMs / 1000);
        setGracePeriodSeconds(seconds);
        showToast("توقفت المباراة مؤقتاً في انتظار عودة اللاعب المتصل", "warning", 5000);

        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
          setGracePeriodSeconds((prev) => {
            if (prev === null || prev <= 1) {
              if (timerRef.current) clearInterval(timerRef.current);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    );

    newSocket.on(
      SOCKET_EVENTS.SERVER.MATCH_RESUMED,
      () => {
        setIsPaused(false);
        setPausedPlayerId(null);
        setGracePeriodSeconds(null);
        if (timerRef.current) clearInterval(timerRef.current);
        showToast("عاد اللاعب واستؤنفت المباراة!", "success");
      }
    );

    newSocket.on(
      SOCKET_EVENTS.SERVER.MATCH_ABANDONED,
      (data: { roomId: string; reason: string }) => {
        setIsPaused(false);
        setGracePeriodSeconds(null);
        if (timerRef.current) clearInterval(timerRef.current);
        showToast(`أُلغيت المباراة: ${data.reason}`, "error", 6000);
      }
    );

    newSocket.connect();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      newSocket.removeAllListeners();
      newSocket.disconnect();
    };
  }, [token, user, showToast]);

  // ---------------- ACTIONS ----------------

  const createRoom = useCallback(
    async (gameMode: "1v1" | "2v2" = "2v2", customUsername?: string) => {
      if (!socketRef.current || !socketRef.current.connected) {
        showToast("غير متصل بالخادم. يرجى الانتظار...", "error");
        return;
      }
      socketRef.current.emit(SOCKET_EVENTS.CLIENT.ROOM_CREATE, {
        gameMode,
        username: customUsername || user?.username,
        avatarUrl: user?.avatarUrl,
      });
    },
    [user, showToast]
  );

  const joinRoom = useCallback(
    async (roomCode: string, customUsername?: string) => {
      if (!socketRef.current || !socketRef.current.connected) {
        showToast("غير متصل بالخادم. يرجى الانتظار...", "error");
        return;
      }
      socketRef.current.emit(SOCKET_EVENTS.CLIENT.ROOM_JOIN, {
        roomCode: roomCode.trim().toUpperCase(),
        username: customUsername || user?.username,
        avatarUrl: user?.avatarUrl,
      });
    },
    [user, showToast]
  );

  const leaveRoom = useCallback(async () => {
    if (!socketRef.current) return;
    socketRef.current.emit(SOCKET_EVENTS.CLIENT.ROOM_LEAVE);
    setRoomDetail(null);
    setPlayerView(null);
  }, []);

  const startMatch = useCallback(async () => {
    if (!socketRef.current) return;
    socketRef.current.emit(SOCKET_EVENTS.CLIENT.MATCH_START);
  }, []);

  const playCard = useCallback(
    async (cardId: CardId, selectedTableCardIds: CardId[]) => {
      if (!socketRef.current || !playerView) return;
      if (!playerView.isMyTurn) {
        showToast("ليس دورك الآن!", "warning");
        return;
      }

      setIsActionInProgress(true);

      const clientActionId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `action_${Date.now()}_${Math.random()}`;

      socketRef.current.emit(SOCKET_EVENTS.CLIENT.GAME_PLAY_CARD, {
        cardId,
        selectedTableCardIds,
        expectedStateVersion: playerView.stateVersion,
        clientActionId,
      });
    },
    [playerView, showToast]
  );

  const sendEmote = useCallback(
    async (emote: string) => {
      if (!socketRef.current || !socketRef.current.connected) {
        showToast("غير متصل بالخادم لإرسال التفاعل", "error");
        return;
      }
      socketRef.current.emit(SOCKET_EVENTS.CLIENT.CHAT_SEND_EMOTE, { emote });
    },
    [showToast]
  );

  const clearCelebration = useCallback(() => {
    setShkebaCelebration(null);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connectionStatus,
        roomDetail,
        playerView,
        recentEvents,
        lastError,
        isPaused,
        pausedPlayerId,
        gracePeriodSeconds,
        isActionInProgress,
        shkebaCelebration,
        activeEmotes,
        createRoom,
        joinRoom,
        leaveRoom,
        startMatch,
        playCard,
        sendEmote,
        clearCelebration,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useGameSocket(): SocketContextType {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useGameSocket must be used within a SocketProvider");
  }
  return context;
}
