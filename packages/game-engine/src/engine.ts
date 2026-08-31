import type { CardId } from "./types/card.js";
import type {
  Seat,
  Team,
  GameMode,
  GameState,
  PlayerView,
  ShkebaEventRecord,
} from "./types/state.js";
import type { GameEvent } from "./types/events.js";
import { GameEngineError } from "./types/errors.js";
import { createStandardDeck, shuffleDeck } from "./logic/deck.js";
import {
  getNextSeat,
  getNextSeatClockwise,
  getTeamForSeat,
} from "./logic/team.js";
import {
  getLegalCaptures,
  validateCaptureSelection,
  type LegalCaptureOption,
} from "./logic/captures.js";
import { executeDeal } from "./logic/deals.js";
import { checkShkeba } from "./logic/shkeba.js";
import { calculateRoundScore } from "./logic/scoring.js";
import { determineNextDealer } from "./logic/dealer.js";
import { assertStateInvariants } from "./logic/invariants.js";

export const ENGINE_RULES_VERSION = "1.0.0";
export const INITIAL_TARGET_SCORE = 61;

export interface CreateMatchOptions {
  readonly matchId?: string;
  readonly gameMode?: GameMode;
  readonly initialDealerSeat?: Seat;
  readonly customDeck?: readonly CardId[];
  readonly shuffleFn?: () => number;
}

export interface PlayCardAction {
  readonly seat: Seat;
  readonly cardId: CardId;
  readonly selectedTableCardIds: readonly CardId[];
  readonly expectedStateVersion: number;
  readonly clientActionId?: string;
}

export interface EngineActionResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

export interface LegalMovesForSeat {
  readonly seat: Seat;
  readonly isTurn: boolean;
  readonly moves: readonly {
    readonly cardId: CardId;
    readonly legalCaptures: readonly LegalCaptureOption[];
  }[];
}

/**
 * Creates and initializes a new match in Deal 1 of Round 1.
 */
export function createMatch(options: CreateMatchOptions = {}): EngineActionResult {
  const matchId = options.matchId ?? `match_${Date.now()}`;
  const gameMode: GameMode = options.gameMode ?? "2v2";
  const dealerSeat: Seat = options.initialDealerSeat ?? 0;
  const targetScore = INITIAL_TARGET_SCORE;

  const rawDeck = options.customDeck ?? createStandardDeck();
  const deck = options.customDeck ? [...rawDeck] : shuffleDeck(rawDeck, options.shuffleFn);

  // First player to act is the player to the right of dealer (mode aware)
  const firstTurnSeat = getNextSeat(dealerSeat, gameMode);

  // Execute Deal 1: 4 cards to table, 3 to each active player
  const dealResult = executeDeal(deck, [], dealerSeat, 1, gameMode);

  const initialState: GameState = {
    matchId,
    gameMode,
    rulesVersion: ENGINE_RULES_VERSION,
    stateVersion: 1,
    phase: "PLAYING",
    targetScore,
    roundNumber: 1,
    dealNumber: 1,
    turnNumberInDeal: 0,
    totalTurnsPlayedInRound: 0,
    dealerSeat,
    turnSeat: firstTurnSeat,
    lastSuccessfulCaptureSeat: null,

    deck: dealResult.remainingDeck,
    handsBySeat: dealResult.handsBySeat,
    tableCardIds: dealResult.tableCardIds,
    capturedCardIdsBySeat: {
      0: [],
      1: [],
      2: [],
      3: [],
    },

    shkebasInCurrentRound: [],
    matchScoreByTeam: {
      0: 0,
      1: 0,
    },
    nineDinariCountByTeam: {
      0: 0,
      1: 0,
    },
    roundScoreHistory: [],
    winnerTeam: null,
  };

  assertStateInvariants(initialState);

  const initialEvents: GameEvent[] = [
    {
      type: "DEAL_STARTED",
      roundNumber: 1,
      dealNumber: 1,
      tableCardIds: dealResult.tableCardIds,
    },
  ];

  return {
    state: initialState,
    events: initialEvents,
  };
}

/**
 * Starts the next round for a match that is in ROUND_ENDED phase.
 */
export function startNextRound(
  state: GameState,
  options: { customDeck?: readonly CardId[]; shuffleFn?: () => number } = {}
): EngineActionResult {
  if (state.phase !== "ROUND_ENDED") {
    throw new GameEngineError(
      "INVALID_ACTION",
      `Cannot start next round while game phase is ${state.phase}. Must be ROUND_ENDED.`
    );
  }

  const mode = state.gameMode ?? "2v2";

  // Get score of the last round to determine the next dealer
  const lastRound = state.roundScoreHistory[state.roundScoreHistory.length - 1];
  const nextDealerSeat = determineNextDealer({
    currentDealerSeat: state.dealerSeat,
    team0RoundPoints: lastRound.team0.totalRoundPoints,
    team1RoundPoints: lastRound.team1.totalRoundPoints,
    mode,
  });

  const nextRoundNumber = state.roundNumber + 1;
  const rawDeck = options.customDeck ?? createStandardDeck();
  const deck = options.customDeck ? [...rawDeck] : shuffleDeck(rawDeck, options.shuffleFn);

  const firstTurnSeat = getNextSeat(nextDealerSeat, mode);
  const dealResult = executeDeal(deck, [], nextDealerSeat, 1, mode);

  const nextState: GameState = {
    ...state,
    stateVersion: state.stateVersion + 1,
    phase: "PLAYING",
    roundNumber: nextRoundNumber,
    dealNumber: 1,
    turnNumberInDeal: 0,
    totalTurnsPlayedInRound: 0,
    dealerSeat: nextDealerSeat,
    turnSeat: firstTurnSeat,
    lastSuccessfulCaptureSeat: null,

    deck: dealResult.remainingDeck,
    handsBySeat: dealResult.handsBySeat,
    tableCardIds: dealResult.tableCardIds,
    capturedCardIdsBySeat: {
      0: [],
      1: [],
      2: [],
      3: [],
    },
    shkebasInCurrentRound: [],
  };

  assertStateInvariants(nextState);

  const events: GameEvent[] = [
    {
      type: "DEAL_STARTED",
      roundNumber: nextRoundNumber,
      dealNumber: 1,
      tableCardIds: dealResult.tableCardIds,
    },
  ];

  return {
    state: nextState,
    events,
  };
}

/**
 * Applies a playCard action from a player according to pure deterministic Shkeba rules.
 */
export function applyPlayCardAction(
  state: GameState,
  action: PlayCardAction
): EngineActionResult {
  // 1. Validate game phase
  if (state.phase === "MATCH_FINISHED") {
    throw new GameEngineError("MATCH_FINISHED", "Match has already concluded.");
  }
  if (state.phase !== "PLAYING") {
    throw new GameEngineError(
      "ROUND_NOT_IN_PLAY",
      `Cannot play card in phase ${state.phase}.`
    );
  }

  // 2. Validate state version
  if (action.expectedStateVersion !== state.stateVersion) {
    throw new GameEngineError(
      "INVALID_STATE_VERSION",
      `Expected stateVersion ${action.expectedStateVersion}, but current stateVersion is ${state.stateVersion}.`
    );
  }

  // 3. Validate turn
  if (action.seat !== state.turnSeat) {
    throw new GameEngineError(
      "NOT_YOUR_TURN",
      `It is seat ${state.turnSeat}'s turn, but seat ${action.seat} attempted to play.`
    );
  }

  // 4. Validate card ownership
  const playerHand = state.handsBySeat[action.seat];
  if (!playerHand.includes(action.cardId)) {
    throw new GameEngineError(
      "CARD_NOT_IN_HAND",
      `Card ${action.cardId} is not in seat ${action.seat}'s hand.`
    );
  }

  // 5. Validate capture selection under strict priority
  const captureResult = validateCaptureSelection(
    action.cardId,
    action.selectedTableCardIds,
    state.tableCardIds
  );

  const events: GameEvent[] = [];

  // 6. Update Hand (remove played card)
  const newHandsBySeat = {
    ...state.handsBySeat,
    [action.seat]: playerHand.filter((id) => id !== action.cardId),
  };

  // 7. Update Table and Captured
  let newTable: CardId[] = [...state.tableCardIds];
  const newCaptured: Record<Seat, CardId[]> = {
    0: [...state.capturedCardIdsBySeat[0]],
    1: [...state.capturedCardIdsBySeat[1]],
    2: [...state.capturedCardIdsBySeat[2]],
    3: [...state.capturedCardIdsBySeat[3]],
  };

  let newLastCaptureSeat = state.lastSuccessfulCaptureSeat;

  if (captureResult.type === "DROP") {
    newTable.push(action.cardId);
  } else {
    // Remove captured cards from table
    const capturedSet = new Set(captureResult.capturedCardIds);
    newTable = newTable.filter((id) => !capturedSet.has(id));

    // Add played card + captured cards to player's captured pile
    newCaptured[action.seat].push(action.cardId, ...captureResult.capturedCardIds);
    newLastCaptureSeat = action.seat;
  }

  // Emit CARD_PLAYED
  events.push({
    type: "CARD_PLAYED",
    seat: action.seat,
    cardId: action.cardId,
  });

  // Emit CARDS_CAPTURED if a capture was made
  if (captureResult.type !== "DROP") {
    events.push({
      type: "CARDS_CAPTURED",
      seat: action.seat,
      playedCardId: action.cardId,
      capturedCardIds: captureResult.capturedCardIds,
      captureType: captureResult.type,
    });
  }

  const mode = state.gameMode ?? "2v2";
  const turnsPerDeal = mode === "1v1" ? 6 : 12;
  const maxDeals = mode === "1v1" ? 6 : 3;

  const nextTurnNumberInDeal = state.turnNumberInDeal + 1;
  const nextTotalTurnsInRound = state.totalTurnsPlayedInRound + 1;
  const isLastCardOfRound = state.dealNumber === maxDeals && nextTurnNumberInDeal === turnsPerDeal;

  // 8. Check for Shkeba
  const shkebaOutcome = checkShkeba(
    action.cardId,
    captureResult.type,
    newTable.length,
    isLastCardOfRound
  );

  const newShkebasInRound: ShkebaEventRecord[] = [...state.shkebasInCurrentRound];

  if (shkebaOutcome.isShkeba) {
    const playerTeam = getTeamForSeat(action.seat);
    newShkebasInRound.push({
      seat: action.seat,
      team: playerTeam,
      cardId: action.cardId,
      points: shkebaOutcome.points,
      dealNumber: state.dealNumber,
      turnNumber: nextTotalTurnsInRound,
    });

    events.push({
      type: "SHKEBA",
      seat: action.seat,
      team: playerTeam,
      cardId: action.cardId,
      points: shkebaOutcome.points,
    });
  }

  // 9. Evaluate Deal and Round Progression
  let nextPhase: GameState["phase"] = "PLAYING";
  let nextDealNumber = state.dealNumber;
  let resetTurnNumberInDeal = nextTurnNumberInDeal;
  let remainingDeck = state.deck;
  let nextTurnSeat = getNextSeat(action.seat, mode);
  let updatedMatchScore = { ...state.matchScoreByTeam };
  let updatedNineDinariCount = { ...state.nineDinariCountByTeam };
  let updatedTargetScore = state.targetScore;
  let winnerTeam: Team | null = state.winnerTeam;
  const roundHistory = [...state.roundScoreHistory];

  // If deal is finished (all turns of active players completed)
  if (nextTurnNumberInDeal === turnsPerDeal) {
    events.push({
      type: "DEAL_FINISHED",
      roundNumber: state.roundNumber,
      dealNumber: state.dealNumber,
    });

    if (state.dealNumber < maxDeals) {
      // Advance to next deal in current round
      nextDealNumber = (state.dealNumber + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      resetTurnNumberInDeal = 0;

      const nextDealResult = executeDeal(
        state.deck,
        newTable,
        state.dealerSeat,
        nextDealNumber,
        mode
      );

      remainingDeck = nextDealResult.remainingDeck;
      newTable = [...nextDealResult.tableCardIds];
      Object.assign(newHandsBySeat, nextDealResult.handsBySeat);

      events.push({
        type: "DEAL_STARTED",
        roundNumber: state.roundNumber,
        dealNumber: nextDealNumber,
      });

      events.push({
        type: "TURN_CHANGED",
        previousSeat: action.seat,
        nextSeat: nextTurnSeat,
      });
    } else {
      // Final Deal completed: Round is finished (40 cards total played)
      // Step A: Sweep remaining table cards to lastSuccessfulCaptureSeat (or dealer)
      const sweepRecipientSeat: Seat =
        newLastCaptureSeat !== null ? newLastCaptureSeat : state.dealerSeat;

      const sweptCards = [...newTable];
      if (sweptCards.length > 0) {
        newCaptured[sweepRecipientSeat].push(...sweptCards);
        newTable = [];
      }

      events.push({
        type: "ROUND_FINISHED",
        roundNumber: state.roundNumber,
        tableCardsGivenToSeat: sweepRecipientSeat,
        remainingTableCards: sweptCards,
      });

      // Step B: Calculate round score & Two Safira evaluation
      const scoreOutcome = calculateRoundScore({
        roundNumber: state.roundNumber,
        capturedCardsBySeat: newCaptured,
        shkebasInRound: newShkebasInRound,
        currentMatchScore: state.matchScoreByTeam,
        currentTargetScore: state.targetScore,
        currentNineDinariCount: state.nineDinariCountByTeam,
      });

      roundHistory.push(scoreOutcome.breakdown);
      updatedMatchScore = scoreOutcome.updatedMatchScore;
      updatedNineDinariCount = scoreOutcome.updatedNineDinariCount;
      updatedTargetScore = scoreOutcome.newTargetScore;

      events.push({
        type: "ROUND_SCORED",
        breakdown: scoreOutcome.breakdown,
        newMatchScore: updatedMatchScore,
      });

      if (scoreOutcome.isTargetExtended) {
        events.push({
          type: "TARGET_EXTENDED",
          previousTarget: state.targetScore,
          newTarget: updatedTargetScore,
        });
      }

      if (scoreOutcome.winnerTeam !== null) {
        nextPhase = "MATCH_FINISHED";
        winnerTeam = scoreOutcome.winnerTeam;
        events.push({
          type: "MATCH_FINISHED",
          winnerTeam: scoreOutcome.winnerTeam,
          finalScore: updatedMatchScore,
          reason: scoreOutcome.winReason ?? "TARGET_REACHED",
        });
      } else {
        nextPhase = "ROUND_ENDED";
      }
    }
  } else {
    // Normal turn change within deal
    events.push({
      type: "TURN_CHANGED",
      previousSeat: action.seat,
      nextSeat: nextTurnSeat,
    });
  }

  const newState: GameState = {
    ...state,
    stateVersion: state.stateVersion + 1,
    phase: nextPhase,
    targetScore: updatedTargetScore,
    dealNumber: nextDealNumber,
    turnNumberInDeal: resetTurnNumberInDeal,
    totalTurnsPlayedInRound: nextTotalTurnsInRound,
    turnSeat: nextTurnSeat,
    lastSuccessfulCaptureSeat: newLastCaptureSeat,

    deck: remainingDeck,
    handsBySeat: newHandsBySeat,
    tableCardIds: newTable,
    capturedCardIdsBySeat: newCaptured,

    shkebasInCurrentRound: newShkebasInRound,
    matchScoreByTeam: updatedMatchScore,
    nineDinariCountByTeam: updatedNineDinariCount,
    roundScoreHistory: roundHistory,
    winnerTeam,
  };

  assertStateInvariants(newState);

  return {
    state: newState,
    events,
  };
}

/**
 * Returns all legal card moves and their legal capture combinations for a specific seat.
 */
export function getLegalMoves(state: GameState, seat: Seat): LegalMovesForSeat {
  const isTurn = state.phase === "PLAYING" && state.turnSeat === seat;
  const hand = state.handsBySeat[seat];

  const moves = hand.map((cardId) => ({
    cardId,
    legalCaptures: getLegalCaptures(cardId, state.tableCardIds),
  }));

  return {
    seat,
    isTurn,
    moves,
  };
}

/**
 * Converts GameState to a filtered PlayerView for a specific seat.
 */
export function toPlayerView(state: GameState, seat: Seat): PlayerView {
  return {
    matchId: state.matchId,
    gameMode: state.gameMode,
    rulesVersion: state.rulesVersion,
    stateVersion: state.stateVersion,
    mySeat: seat,
    myTeam: getTeamForSeat(seat),
    phase: state.phase,
    targetScore: state.targetScore,
    roundNumber: state.roundNumber,
    dealNumber: state.dealNumber,
    dealerSeat: state.dealerSeat,
    turnSeat: state.turnSeat,
    isMyTurn: state.phase === "PLAYING" && state.turnSeat === seat,
    lastSuccessfulCaptureSeat: state.lastSuccessfulCaptureSeat,

    myHand: state.handsBySeat[seat],
    handCountsBySeat: {
      0: state.handsBySeat[0].length,
      1: state.handsBySeat[1].length,
      2: state.handsBySeat[2].length,
      3: state.handsBySeat[3].length,
    },
    tableCardIds: state.tableCardIds,
    capturedCountsBySeat: {
      0: state.capturedCardIdsBySeat[0].length,
      1: state.capturedCardIdsBySeat[1].length,
      2: state.capturedCardIdsBySeat[2].length,
      3: state.capturedCardIdsBySeat[3].length,
    },
    deckCount: state.deck.length,

    shkebasInCurrentRound: state.shkebasInCurrentRound,
    matchScoreByTeam: state.matchScoreByTeam,
    nineDinariCountByTeam: state.nineDinariCountByTeam,
    winnerTeam: state.winnerTeam,
  };
}

/**
 * Checks if the match has concluded.
 */
export function isMatchFinished(state: GameState): boolean {
  return state.phase === "MATCH_FINISHED";
}
