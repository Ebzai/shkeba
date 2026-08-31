import type { CardId } from "./card.js";
import type { Seat, Team, RoundScoreBreakdown } from "./state.js";

export type GameEventType =
  | "CARD_PLAYED"
  | "CARDS_CAPTURED"
  | "SHKEBA"
  | "TURN_CHANGED"
  | "DEAL_STARTED"
  | "DEAL_FINISHED"
  | "ROUND_FINISHED"
  | "ROUND_SCORED"
  | "TARGET_EXTENDED"
  | "MATCH_FINISHED";

export interface CardPlayedEvent {
  readonly type: "CARD_PLAYED";
  readonly seat: Seat;
  readonly cardId: CardId;
}

export interface CardsCapturedEvent {
  readonly type: "CARDS_CAPTURED";
  readonly seat: Seat;
  readonly playedCardId: CardId;
  readonly capturedCardIds: readonly CardId[];
  readonly captureType: "MATCHING" | "SUM";
}

export interface ShkebaEvent {
  readonly type: "SHKEBA";
  readonly seat: Seat;
  readonly team: Team;
  readonly cardId: CardId;
  readonly points: number;
}

export interface TurnChangedEvent {
  readonly type: "TURN_CHANGED";
  readonly previousSeat: Seat;
  readonly nextSeat: Seat;
}

export interface DealStartedEvent {
  readonly type: "DEAL_STARTED";
  readonly roundNumber: number;
  readonly dealNumber: 1 | 2 | 3 | 4 | 5 | 6;
  readonly tableCardIds?: readonly CardId[];
}

export interface DealFinishedEvent {
  readonly type: "DEAL_FINISHED";
  readonly roundNumber: number;
  readonly dealNumber: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface RoundFinishedEvent {
  readonly type: "ROUND_FINISHED";
  readonly roundNumber: number;
  readonly tableCardsGivenToSeat: Seat;
  readonly remainingTableCards: readonly CardId[];
}

export interface RoundScoredEvent {
  readonly type: "ROUND_SCORED";
  readonly breakdown: RoundScoreBreakdown;
  readonly newMatchScore: {
    readonly 0: number;
    readonly 1: number;
  };
}

export interface TargetExtendedEvent {
  readonly type: "TARGET_EXTENDED";
  readonly previousTarget: number;
  readonly newTarget: number;
}

export interface MatchFinishedEvent {
  readonly type: "MATCH_FINISHED";
  readonly winnerTeam: Team;
  readonly finalScore: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly reason:
    | "TARGET_REACHED"
    | "DINARI_10_INSTANT_WIN"
    | "TWO_SAFIRA_INSTANT_WIN";
}

export type GameEvent =
  | CardPlayedEvent
  | CardsCapturedEvent
  | ShkebaEvent
  | TurnChangedEvent
  | DealStartedEvent
  | DealFinishedEvent
  | RoundFinishedEvent
  | RoundScoredEvent
  | TargetExtendedEvent
  | MatchFinishedEvent;
