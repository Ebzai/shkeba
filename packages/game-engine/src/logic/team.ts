import type { Seat, Team, GameMode } from "../types/state.js";

/**
 * Derives the team for a given player seat.
 * Team 0: Seat 0 (and Seat 2 in 2v2)
 * Team 1: Seat 1 (and Seat 3 in 2v2)
 */
export function getTeamForSeat(seat: Seat): Team {
  return (seat % 2) as Team;
}

/**
 * Returns the teammate seat for a given player seat.
 */
export function getTeammateSeat(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

/**
 * Returns the opponent team.
 */
export function getOpponentTeam(team: Team): Team {
  return team === 0 ? 1 : 0;
}

/**
 * Returns both seats belonging to a team in 2v2 mode.
 */
export function getSeatsForTeam(team: Team): readonly [Seat, Seat] {
  return team === 0 ? [0, 2] : [1, 3];
}

/**
 * Calculates the next seat in turn order depending on game mode.
 */
export function getNextSeat(seat: Seat, mode: GameMode = "2v2"): Seat {
  if (mode === "1v1") {
    return ((seat + 1) % 2) as Seat;
  }
  return ((seat + 1) % 4) as Seat;
}

/**
 * Calculates the next seat in clockwise order.
 */
export function getNextSeatClockwise(seat: Seat, mode: GameMode = "2v2"): Seat {
  return getNextSeat(seat, mode);
}
