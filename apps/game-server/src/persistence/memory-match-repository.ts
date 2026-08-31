import type { GameState, RoundScoreBreakdown } from "@shkeba/game-engine";
import {
  type IMatchRepository,
  type MatchRecord,
  type MatchSnapshotRecord,
} from "./match-repository.js";
import { serializeGameState, deserializeGameState } from "./serializer.js";

export class MemoryMatchRepository implements IMatchRepository {
  private readonly matches = new Map<string, MatchRecord>();
  private readonly snapshots = new Map<string, MatchSnapshotRecord[]>(); // matchId -> snapshots
  private readonly roundResults = new Map<string, Array<{ roundNumber: number; data: any }>>();
  private shouldFailNextSave = false;

  /**
   * Test helper to simulate persistence failure and test the "no broadcast on failure" rule.
   */
  public simulateFailureOnNextSave(shouldFail: boolean = true): void {
    this.shouldFailNextSave = shouldFail;
  }

  public async createMatch(roomId: string, matchId: string, initialState: GameState): Promise<void> {
    if (this.shouldFailNextSave) {
      this.shouldFailNextSave = false;
      throw new Error("PERSISTENCE_FAILURE: Simulated database write error");
    }

    const now = new Date();
    const matchRecord: MatchRecord = {
      id: matchId,
      roomId,
      status: "in_progress",
      rulesVersion: initialState.rulesVersion,
      targetScore: initialState.targetScore,
      currentStateVersion: initialState.stateVersion,
      winnerTeam: initialState.winnerTeam,
      createdAt: now,
      updatedAt: now,
      finishedAt: null,
    };

    this.matches.set(matchId, matchRecord);

    const serialized = serializeGameState(initialState);
    const deserialized = deserializeGameState(serialized);

    const snapshot: MatchSnapshotRecord = {
      matchId,
      stateVersion: initialState.stateVersion,
      rulesVersion: initialState.rulesVersion,
      phase: initialState.phase,
      state: deserialized,
      createdAt: now,
    };

    this.snapshots.set(matchId, [snapshot]);
  }

  public async saveMatchSnapshot(matchId: string, state: GameState): Promise<void> {
    if (this.shouldFailNextSave) {
      this.shouldFailNextSave = false;
      throw new Error("PERSISTENCE_FAILURE: Simulated database write error");
    }

    const existingSnapshots = this.snapshots.get(matchId) || [];
    const latest = existingSnapshots[existingSnapshots.length - 1];

    if (latest && state.stateVersion <= latest.stateVersion) {
      throw new Error(
        `CONCURRENCY_ERROR: Cannot save stateVersion ${state.stateVersion} because current version is ${latest.stateVersion}`
      );
    }

    const serialized = serializeGameState(state);
    const deserialized = deserializeGameState(serialized);

    const snapshot: MatchSnapshotRecord = {
      matchId,
      stateVersion: state.stateVersion,
      rulesVersion: state.rulesVersion,
      phase: state.phase,
      state: deserialized,
      createdAt: new Date(),
    };

    existingSnapshots.push(snapshot);
    this.snapshots.set(matchId, existingSnapshots);

    const match = this.matches.get(matchId);
    if (match) {
      this.matches.set(matchId, {
        ...match,
        currentStateVersion: state.stateVersion,
        winnerTeam: state.winnerTeam,
        status: state.phase === "MATCH_FINISHED" ? "finished" : match.status,
        updatedAt: new Date(),
        finishedAt: state.phase === "MATCH_FINISHED" ? new Date() : match.finishedAt,
      });
    }
  }

  public async getLatestSnapshot(matchId: string): Promise<MatchSnapshotRecord | null> {
    const snaps = this.snapshots.get(matchId);
    if (!snaps || snaps.length === 0) return null;

    const latest = snaps[snaps.length - 1];
    return {
      ...latest,
      state: deserializeGameState(serializeGameState(latest.state)),
    };
  }

  public async saveRoundResult(
    matchId: string,
    roundBreakdown: RoundScoreBreakdown,
    team0MatchScore: number,
    team1MatchScore: number
  ): Promise<void> {
    const existing = this.roundResults.get(matchId) || [];
    existing.push({
      roundNumber: roundBreakdown.roundNumber,
      data: {
        roundBreakdown,
        team0MatchScore,
        team1MatchScore,
        createdAt: new Date(),
      },
    });
    this.roundResults.set(matchId, existing);
  }

  public async updateMatchStatus(
    matchId: string,
    status: "in_progress" | "paused" | "finished" | "abandoned",
    winnerTeam?: number | null
  ): Promise<void> {
    const match = this.matches.get(matchId);
    if (match) {
      this.matches.set(matchId, {
        ...match,
        status,
        winnerTeam: winnerTeam !== undefined ? winnerTeam : match.winnerTeam,
        updatedAt: new Date(),
        finishedAt: status === "finished" || status === "abandoned" ? new Date() : match.finishedAt,
      });
    }
  }

  public async getActiveMatches(): Promise<Array<{ matchId: string; roomId: string; status: string; stateVersion: number }>> {
    const active: Array<{ matchId: string; roomId: string; status: string; stateVersion: number }> = [];
    for (const match of this.matches.values()) {
      if (match.status === "in_progress" || match.status === "paused") {
        active.push({
          matchId: match.id,
          roomId: match.roomId,
          status: match.status,
          stateVersion: match.currentStateVersion,
        });
      }
    }
    return active;
  }
}
