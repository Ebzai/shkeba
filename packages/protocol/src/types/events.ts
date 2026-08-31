/**
 * Socket.IO Event Name Constants
 */

export const SOCKET_EVENTS = {
  // Client -> Server
  CLIENT: {
    ROOM_CREATE: "room:create",
    ROOM_JOIN: "room:join",
    ROOM_LEAVE: "room:leave",
    MATCH_START: "match:start",
    GAME_PLAY_CARD: "game:play_card",
    CHAT_SEND_EMOTE: "chat:send_emote",
  },
  // Server -> Client
  SERVER: {
    ROOM_UPDATED: "room:updated",
    ROOM_LEFT: "room:left",
    MATCH_STARTED: "match:started",
    GAME_VIEW_UPDATED: "game:view_updated",
    GAME_EVENTS: "game:events",
    GAME_ERROR: "game:error",
    MATCH_PAUSED: "match:paused",
    MATCH_RESUMED: "match:resumed",
    MATCH_ABANDONED: "match:abandoned",
    CHAT_EMOTE_RECEIVED: "chat:emote_received",
  },
} as const;

export type ClientSocketEvent =
  (typeof SOCKET_EVENTS.CLIENT)[keyof typeof SOCKET_EVENTS.CLIENT];
export type ServerSocketEvent =
  (typeof SOCKET_EVENTS.SERVER)[keyof typeof SOCKET_EVENTS.SERVER];
