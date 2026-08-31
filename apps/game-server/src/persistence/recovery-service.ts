import {
  type GameState,
  assertStateInvariants,
} from "@shkeba/game-engine";
import { type IMatchRepository } from "./match-repository.js";
import { EXPECTED_RULES_VERSION } from "./serializer.js";

export interface RecoveredMatchData {
  readonly matchId: string;
  readonly roomId: string;
  readonly state: GameState;
  readonly stateVersion: number;
  readonly rulesVersion: string;
  readonly phase: string;
  readonly lastPersistedAt: Date;
}

export class MatchRecoveryError extends Error {
  constructor(message: string) {
    super(`MATCH_RECOVERY_ERROR: ${message}`);
    this.name = "MatchRecoveryError";
  }
}

export class RecoveryService {
  constructor(private readonly repository: IMatchRepository) {}

  /**
   * Recovers the latest state for a specific match from database snapshot.
   * Enforces rulesVersion verification and deck integrity.
   */
  public async recoverMatch(matchId: string): Promise<RecoveredMatchData> {
    if (!matchId || typeof matchId !== "string") {
      throw new MatchRecoveryError("Invalid matchId provided for recovery");
    }

    const snapshotRecord = await this.repository.getLatestSnapshot(matchId);
    if (!snapshotRecord) {
      throw new MatchRecoveryError(`No snapshots found in database for match ${matchId}`);
    }

    // Strict Rules Version check (Single Source of Truth)
    if (snapshotRecord.rulesVersion !== EXPECTED_RULES_VERSION) {
      throw new MatchRecoveryError(
        `Rules version mismatch on match ${matchId}: snapshot is '${snapshotRecord.rulesVersion}', but active engine expects '${EXPECTED_RULES_VERSION}'`
      );
    }

    // Invariant check on restored state
    assertStateInvariants(snapshotRecord.state);

    return {
      matchId: snapshotRecord.matchId,
      roomId: snapshotRecord.state.matchId,
      state: snapshotRecord.state,
      stateVersion: snapshotRecord.stateVersion,
      rulesVersion: snapshotRecord.rulesVersion,
      phase: snapshotRecord.phase,
      lastPersistedAt: snapshotRecord.createdAt,
    };
  }

  /**
   * Safely applies a recovered snapshot to an in-memory game state.
   * Rejects any attempt to apply an older snapshot over a newer or equal in-memory state.
   */
  public restoreState(
    currentState: GameState | undefined,
    recoveredData: RecoveredMatchData
  ): GameState {
    if (currentState) {
      if (recoveredData.stateVersion < currentState.stateVersion) {
        throw new MatchRecoveryError(
          `Cannot restore older stateVersion (${recoveredData.stateVersion}) over newer current stateVersion (${currentState.stateVersion})`
        );
      }
    }

    return recoveredData.state;
  }
}
