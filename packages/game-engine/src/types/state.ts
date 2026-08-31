import type { CardId } from "./card.js";

export type Seat = 0 | 1 | 2 | 3;
export type Team = 0 | 1;
export type GameMode = "1v1" | "2v2";

export type GamePhase =
  | "WAITING_FOR_DEAL"
  | "PLAYING"
  | "ROUND_ENDED"
  | "MATCH_FINISHED";

export interface ShkebaEventRecord {
  readonly seat: Seat;
  readonly team: Team;
  readonly cardId: CardId;
  readonly points: number;
  readonly dealNumber: number;
  readonly turnNumber: number;
}

export interface RoundScoreDetail {
  readonly cardsCount: number;
  readonly cardsPoint: number;
  readonly dinariCount: number;
  readonly dinariPoint: number;
  readonly hasSevenDinari: boolean;
  readonly sevenDinariPoint: number;
  readonly hasDinari9Card: boolean;
  readonly sevensCount: number;
  readonly sixesCount: number;
  readonly barmeelaPoint: number;
  readonly dinari8Bonus: number;
  readonly shkebasCount: number;
  readonly shkebasPoints: number;
  readonly totalRoundPoints: number;
}

export interface RoundScoreBreakdown {
  readonly roundNumber: number;
  readonly team0: RoundScoreDetail;
  readonly team1: RoundScoreDetail;
  readonly isDinari9Triggered: boolean;
  readonly dinari9Team: Team | null;
  readonly isDinari10Triggered: boolean;
  readonly dinari10Team: Team | null;
  readonly isTwoSafiraTriggered?: boolean;
  readonly twoSafiraTeam?: Team | null;
}

export interface GameState {
  readonly matchId: string;
  readonly gameMode: GameMode;
  readonly rulesVersion: string;
  readonly stateVersion: number;
  readonly phase: GamePhase;
  readonly targetScore: number;
  readonly roundNumber: number;
  readonly dealNumber: 1 | 2 | 3 | 4 | 5 | 6;
  readonly turnNumberInDeal: number;
  readonly totalTurnsPlayedInRound: number;
  readonly dealerSeat: Seat;
  readonly turnSeat: Seat;
  readonly lastSuccessfulCaptureSeat: Seat | null;

  readonly deck: readonly CardId[];
  readonly handsBySeat: {
    readonly 0: readonly CardId[];
    readonly 1: readonly CardId[];
    readonly 2: readonly CardId[];
    readonly 3: readonly CardId[];
  };
  readonly tableCardIds: readonly CardId[];
  readonly capturedCardIdsBySeat: {
    readonly 0: readonly CardId[];
    readonly 1: readonly CardId[];
    readonly 2: readonly CardId[];
    readonly 3: readonly CardId[];
  };

  readonly shkebasInCurrentRound: readonly ShkebaEventRecord[];
  readonly matchScoreByTeam: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly nineDinariCountByTeam: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly roundScoreHistory: readonly RoundScoreBreakdown[];
  readonly winnerTeam: Team | null;
}

/**
 * Filtered perspective of the GameState for a specific player seat.
 * Hides other players' private hands and remaining deck order.
 */
export interface PlayerView {
  readonly matchId: string;
  readonly gameMode: GameMode;
  readonly rulesVersion: string;
  readonly stateVersion: number;
  readonly mySeat: Seat;
  readonly myTeam: Team;
  readonly phase: GamePhase;
  readonly targetScore: number;
  readonly roundNumber: number;
  readonly dealNumber: 1 | 2 | 3 | 4 | 5 | 6;
  readonly dealerSeat: Seat;
  readonly turnSeat: Seat;
  readonly isMyTurn: boolean;
  readonly lastSuccessfulCaptureSeat: Seat | null;

  readonly myHand: readonly CardId[];
  readonly handCountsBySeat: {
    readonly 0: number;
    readonly 1: number;
    readonly 2: number;
    readonly 3: number;
  };
  readonly tableCardIds: readonly CardId[];
  readonly capturedCountsBySeat: {
    readonly 0: number;
    readonly 1: number;
    readonly 2: number;
    readonly 3: number;
  };
  readonly deckCount: number;

  readonly shkebasInCurrentRound: readonly ShkebaEventRecord[];
  readonly matchScoreByTeam: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly nineDinariCountByTeam: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly winnerTeam: Team | null;
}
