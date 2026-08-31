/**
 * Room and Lobby DTO Types
 */

export type RoomStatus =
  | "lobby"
  | "in_match"
  | "paused"
  | "abandoned"
  | "closed";

export type SeatNumber = 0 | 1 | 2 | 3;
export type TeamNumber = 0 | 1;

export type GameMode = "1v1" | "2v2";

export interface RoomPlayerDTO {
  readonly playerId: string;
  readonly username: string;
  readonly avatarUrl?: string;
  readonly seat: SeatNumber;
  readonly team: TeamNumber;
  readonly isHost: boolean;
  readonly isConnected: boolean;
}

export interface RoomDetailDTO {
  readonly roomId: string;
  readonly roomCode: string;
  readonly hostPlayerId: string;
  readonly status: RoomStatus;
  readonly players: readonly RoomPlayerDTO[];
  readonly maxPlayers: number;
  readonly requiredPlayersForMatch: number;
  readonly gameMode: GameMode;
  readonly createdAt: string;
  readonly mySeat?: SeatNumber;
  readonly myTeam?: TeamNumber;
}

export interface RoomSummaryDTO {
  readonly roomId: string;
  readonly roomCode: string;
  readonly hostPlayerId: string;
  readonly status: RoomStatus;
  readonly playerCount: number;
  readonly maxPlayers: number;
  readonly gameMode: GameMode;
  readonly createdAt: string;
}
