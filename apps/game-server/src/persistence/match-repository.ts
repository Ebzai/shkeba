import type { GameState, RoundScoreBreakdown } from "@shkeba/game-engine";

export interface MatchRecord {
  readonly id: string;
  readonly roomId: string;
  readonly status: "in_progress" | "paused" | "finished" | "abandoned";
  readonly rulesVersion: string;
  readonly targetScore: number;
  readonly currentStateVersion: number;
  readonly winnerTeam: number | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly finishedAt?: Date | null;
}

export interface MatchSnapshotRecord {
  readonly id?: number;
  readonly matchId: string;
  readonly stateVersion: number;
  readonly rulesVersion: string;
  readonly phase: string;
  readonly state: GameState;
  readonly createdAt: Date;
}

export interface IMatchRepository {
  /**
   * Creates a new match record in the database along with its initial snapshot (stateVersion 0).
   */
  createMatch(roomId: string, matchId: string, initialState: GameState): Promise<void>;

  /**
   * Persists an authoritative match snapshot atomically.
   * MUST be executed and confirmed before any state update is broadcast to players.
   */
  saveMatchSnapshot(matchId: string, state: GameState): Promise<void>;

  /**
   * Retrieves the latest authoritative snapshot for a match.
   * Returns null if no snapshot exists.
   */
  getLatestSnapshot(matchId: string): Promise<MatchSnapshotRecord | null>;

  /**
   * Persists a completed round breakdown into round_results table.
   */
  saveRoundResult(
    matchId: string,
    roundBreakdown: RoundScoreBreakdown,
    team0MatchScore: number,
    team1MatchScore: number
  ): Promise<void>;

  /**
   * Updates match status and optional winner team.
   */
  updateMatchStatus(
    matchId: string,
    status: "in_progress" | "paused" | "finished" | "abandoned",
    winnerTeam?: number | null
  ): Promise<void>;

  /**
   * Finds all active matches for server recovery.
   */
  getActiveMatches(): Promise<Array<{ matchId: string; roomId: string; status: string; stateVersion: number }>>;
}
