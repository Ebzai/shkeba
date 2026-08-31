import { io, type Socket } from "socket.io-client";
import { SOCKET_EVENTS } from "@shkeba/protocol";

const SERVER_URL =
  process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:4000";

/**
 * Creates and initializes a typed Socket.IO client instance for Shkeba.
 */
export function createGameSocket(token: string, username?: string): Socket {
  return io(SERVER_URL, {
    auth: {
      token,
      username,
    },
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}

export { SOCKET_EVENTS };
