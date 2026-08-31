import type { SupabaseClient } from "@supabase/supabase-js";
import type { GameState, RoundScoreBreakdown } from "@shkeba/game-engine";
import {
  type IMatchRepository,
  type MatchSnapshotRecord,
} from "./match-repository.js";
import { serializeGameState, deserializeGameState } from "./serializer.js";
import { getSupabaseAdminClient } from "../db/supabase-client.js";

export class SupabaseMatchRepository implements IMatchRepository {
  private readonly client: SupabaseClient;

  constructor(customClient?: SupabaseClient) {
    if (customClient) {
      this.client = customClient;
    } else {
      const defaultClient = getSupabaseAdminClient();
      if (!defaultClient) {
        throw new Error(
          "SUPABASE_CLIENT_NOT_INITIALIZED: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables must be configured."
        );
      }
      this.client = defaultClient;
    }
  }

  public async createMatch(roomId: string, matchId: string, initialState: GameState): Promise<void> {
    const serialized = serializeGameState(initialState);

    // 1. Insert match record
    const { error: matchError } = await this.client.from("matches").insert({
      id: matchId,
      room_id: roomId,
      status: "in_progress",
      rules_version: initialState.rulesVersion,
      target_score: initialState.targetScore,
      current_state_version: initialState.stateVersion,
      winner_team: initialState.winnerTeam,
    });

    if (matchError) {
      throw new Error(`DB_MATCH_CREATE_FAILED: ${matchError.message}`);
    }

    // 2. Insert initial snapshot (version 0)
    const { error: snapshotError } = await this.client.from("match_snapshots").insert({
      match_id: matchId,
      state_version: initialState.stateVersion,
      rules_version: initialState.rulesVersion,
      phase: initialState.phase,
      serialized_state: serialized,
    });

    if (snapshotError) {
      throw new Error(`DB_SNAPSHOT_CREATE_FAILED: ${snapshotError.message}`);
    }
  }

  public async saveMatchSnapshot(matchId: string, state: GameState): Promise<void> {
    const serialized = serializeGameState(state);

    // 1. Insert snapshot record (atomically checked by UNIQUE constraint on match_id, state_version)
    const { error: snapshotError } = await this.client.from("match_snapshots").insert({
      match_id: matchId,
      state_version: state.stateVersion,
      rules_version: state.rulesVersion,
      phase: state.phase,
      serialized_state: serialized,
    });

    if (snapshotError) {
      throw new Error(`DB_SNAPSHOT_SAVE_FAILED: ${snapshotError.message}`);
    }

    // 2. Update parent match record current version and status
    const updatePayload: Record<string, unknown> = {
      current_state_version: state.stateVersion,
      winner_team: state.winnerTeam,
      updated_at: new Date().toISOString(),
    };

    if (state.phase === "MATCH_FINISHED") {
      updatePayload.status = "finished";
      updatePayload.finished_at = new Date().toISOString();
    }

    const { error: matchUpdateError } = await this.client
      .from("matches")
      .update(updatePayload)
      .eq("id", matchId);

    if (matchUpdateError) {
      throw new Error(`DB_MATCH_UPDATE_FAILED: ${matchUpdateError.message}`);
    }
  }

  public async getLatestSnapshot(matchId: string): Promise<MatchSnapshotRecord | null> {
    const { data, error } = await this.client
      .from("match_snapshots")
      .select("id, match_id, state_version, rules_version, phase, serialized_state, created_at")
      .eq("match_id", matchId)
      .order("state_version", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`DB_GET_SNAPSHOT_FAILED: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    const state = deserializeGameState(data.serialized_state);

    return {
      id: data.id,
      matchId: data.match_id,
      stateVersion: data.state_version,
      rulesVersion: data.rules_version,
      phase: data.phase,
      state,
      createdAt: new Date(data.created_at),
    };
  }

  public async saveRoundResult(
    matchId: string,
    roundBreakdown: RoundScoreBreakdown,
    team0MatchScore: number,
    team1MatchScore: number
  ): Promise<void> {
    const { error } = await this.client.from("round_results").insert({
      match_id: matchId,
      round_number: roundBreakdown.roundNumber,
      team0_points: roundBreakdown.team0.totalRoundPoints,
      team1_points: roundBreakdown.team1.totalRoundPoints,
      team0_match_score: team0MatchScore,
      team1_match_score: team1MatchScore,
      round_score_breakdown: roundBreakdown,
    });

    if (error) {
      throw new Error(`DB_ROUND_RESULT_SAVE_FAILED: ${error.message}`);
    }
  }

  public async updateMatchStatus(
    matchId: string,
    status: "in_progress" | "paused" | "finished" | "abandoned",
    winnerTeam?: number | null
  ): Promise<void> {
    const updatePayload: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (winnerTeam !== undefined) {
      updatePayload.winner_team = winnerTeam;
    }

    if (status === "finished" || status === "abandoned") {
      updatePayload.finished_at = new Date().toISOString();
    }

    const { error } = await this.client
      .from("matches")
      .update(updatePayload)
      .eq("id", matchId);

    if (error) {
      throw new Error(`DB_UPDATE_STATUS_FAILED: ${error.message}`);
    }
  }

  public async getActiveMatches(): Promise<Array<{ matchId: string; roomId: string; status: string; stateVersion: number }>> {
    const { data, error } = await this.client
      .from("matches")
      .select("id, room_id, status, current_state_version")
      .in("status", ["in_progress", "paused"]);

    if (error) {
      throw new Error(`DB_GET_ACTIVE_MATCHES_FAILED: ${error.message}`);
    }

    return (data || []).map((row: any) => ({
      matchId: row.id,
      roomId: row.room_id,
      status: row.status,
      stateVersion: row.current_state_version,
    }));
  }
}
