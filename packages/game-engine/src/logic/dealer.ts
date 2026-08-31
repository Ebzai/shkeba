import type { Seat, Team, GameMode } from "../types/state.js";
import { getNextSeat, getTeamForSeat, getTeammateSeat } from "./team.js";

export interface DetermineNextDealerParams {
  readonly currentDealerSeat: Seat;
  readonly team0RoundPoints: number;
  readonly team1RoundPoints: number;
  readonly mode?: GameMode;
}

/**
 * Determines the dealer for the next round based on the outcome of the completed round.
 *
 * In 1v1 mode:
 * 1. Round Tie: Dealer rotates: (dealer + 1) % 2.
 * 2. Losing player deals.
 *
 * In 2v2 mode:
 * 1. Round Tie: Dealer advances clockwise to the next seat: (dealer + 1) % 4.
 * 2. Losing Team deals:
 *    - If previous dealer was already in the losing team, the deal passes to their teammate: (dealer + 2) % 4.
 *    - If previous dealer was in the winning team, the deal passes to the losing team's player in clockwise order: (dealer + 1) % 4.
 */
export function determineNextDealer(params: DetermineNextDealerParams): Seat {
  const { currentDealerSeat, team0RoundPoints, team1RoundPoints, mode = "2v2" } = params;

  if (mode === "1v1") {
    // 1. Tie in round score -> alternate dealer
    if (team0RoundPoints === team1RoundPoints) {
      return getNextSeat(currentDealerSeat, "1v1");
    }
    // 2. Losing player deals (Team 0 -> Seat 0, Team 1 -> Seat 1)
    const losingTeam: Team = team0RoundPoints < team1RoundPoints ? 0 : 1;
    return losingTeam as Seat;
  }

  // 2v2 Mode
  // 1. Tie in round score -> rotate clockwise
  if (team0RoundPoints === team1RoundPoints) {
    return getNextSeat(currentDealerSeat, "2v2");
  }

  // 2. Determine losing team
  const losingTeam: Team = team0RoundPoints < team1RoundPoints ? 0 : 1;
  const currentDealerTeam = getTeamForSeat(currentDealerSeat);

  if (currentDealerTeam === losingTeam) {
    // Deal remains with losing team, but alternates to the teammate
    return getTeammateSeat(currentDealerSeat);
  }

  // Deal transitions from winning team to losing team (next seat in clockwise order)
  return getNextSeat(currentDealerSeat, "2v2");
}
