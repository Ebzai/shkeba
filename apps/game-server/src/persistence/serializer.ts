import {
  type GameState,
  type CardId,
  type Seat,
  type Team,
  type GameMode,
  type GamePhase,
  assertStateInvariants,
} from "@shkeba/game-engine";

export const EXPECTED_RULES_VERSION = "1.0.0";

export class SerializationError extends Error {
  constructor(message: string) {
    super(`SERIALIZATION_ERROR: ${message}`);
    this.name = "SerializationError";
  }
}

export class DeserializationError extends Error {
  constructor(message: string) {
    super(`DESERIALIZATION_ERROR: ${message}`);
    this.name = "DeserializationError";
  }
}

/**
 * Serializes an authoritative GameState object into a plain JSON-compatible object.
 */
export function serializeGameState(state: GameState): Record<string, unknown> {
  if (!state || typeof state !== "object") {
    throw new SerializationError("GameState must be a non-null object");
  }

  // Validate invariants before serializing
  assertStateInvariants(state);

  return {
    matchId: state.matchId,
    gameMode: state.gameMode || "2v2",
    rulesVersion: state.rulesVersion,
    stateVersion: state.stateVersion,
    phase: state.phase,
    targetScore: state.targetScore,
    roundNumber: state.roundNumber,
    dealNumber: state.dealNumber,
    turnNumberInDeal: state.turnNumberInDeal,
    totalTurnsPlayedInRound: state.totalTurnsPlayedInRound,
    dealerSeat: state.dealerSeat,
    turnSeat: state.turnSeat,
    lastSuccessfulCaptureSeat: state.lastSuccessfulCaptureSeat,
    deck: [...state.deck],
    handsBySeat: {
      0: [...state.handsBySeat[0]],
      1: [...state.handsBySeat[1]],
      2: [...state.handsBySeat[2]],
      3: [...state.handsBySeat[3]],
    },
    tableCardIds: [...state.tableCardIds],
    capturedCardIdsBySeat: {
      0: [...state.capturedCardIdsBySeat[0]],
      1: [...state.capturedCardIdsBySeat[1]],
      2: [...state.capturedCardIdsBySeat[2]],
      3: [...state.capturedCardIdsBySeat[3]],
    },
    shkebasInCurrentRound: state.shkebasInCurrentRound.map((s) => ({ ...s })),
    matchScoreByTeam: {
      0: state.matchScoreByTeam[0],
      1: state.matchScoreByTeam[1],
    },
    nineDinariCountByTeam: {
      0: state.nineDinariCountByTeam?.[0] ?? 0,
      1: state.nineDinariCountByTeam?.[1] ?? 0,
    },
    roundScoreHistory: state.roundScoreHistory.map((r) => ({
      ...r,
      team0: { ...r.team0 },
      team1: { ...r.team1 },
    })),
    winnerTeam: state.winnerTeam,
  };
}

/**
 * Deserializes and validates a raw JSON snapshot into a strongly-typed, invariant-verified GameState.
 */
export function deserializeGameState(raw: unknown): GameState {
  if (!raw || typeof raw !== "object") {
    throw new DeserializationError("Raw state must be a valid JSON object");
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.matchId !== "string" || obj.matchId.trim().length === 0) {
    throw new DeserializationError("Missing or invalid matchId");
  }

  if (typeof obj.rulesVersion !== "string" || obj.rulesVersion !== EXPECTED_RULES_VERSION) {
    throw new DeserializationError(
      `Incompatible rulesVersion: expected '${EXPECTED_RULES_VERSION}', got '${String(obj.rulesVersion)}'`
    );
  }

  if (typeof obj.stateVersion !== "number" || !Number.isInteger(obj.stateVersion) || obj.stateVersion < 0) {
    throw new DeserializationError("Invalid stateVersion: must be a non-negative integer");
  }

  const validPhases: GamePhase[] = ["WAITING_FOR_DEAL", "PLAYING", "ROUND_ENDED", "MATCH_FINISHED"];
  if (typeof obj.phase !== "string" || !validPhases.includes(obj.phase as GamePhase)) {
    throw new DeserializationError(`Invalid phase: ${String(obj.phase)}`);
  }

  if (typeof obj.targetScore !== "number" || obj.targetScore < 61) {
    throw new DeserializationError(`Invalid targetScore: ${String(obj.targetScore)}`);
  }

  if (typeof obj.roundNumber !== "number" || obj.roundNumber < 1) {
    throw new DeserializationError(`Invalid roundNumber: ${String(obj.roundNumber)}`);
  }

  const validDealNumbers = [1, 2, 3, 4, 5, 6];
  if (!validDealNumbers.includes(obj.dealNumber as number)) {
    throw new DeserializationError(`Invalid dealNumber: ${String(obj.dealNumber)}`);
  }

  const dealerSeat = obj.dealerSeat;
  if (dealerSeat !== 0 && dealerSeat !== 1 && dealerSeat !== 2 && dealerSeat !== 3) {
    throw new DeserializationError(`Invalid dealerSeat: ${String(dealerSeat)}`);
  }

  const turnSeat = obj.turnSeat;
  if (turnSeat !== 0 && turnSeat !== 1 && turnSeat !== 2 && turnSeat !== 3) {
    throw new DeserializationError(`Invalid turnSeat: ${String(turnSeat)}`);
  }

  const hands = obj.handsBySeat as Record<string, unknown> | undefined;
  if (!hands || typeof hands !== "object" || !Array.isArray(hands["0"]) || !Array.isArray(hands["1"]) || !Array.isArray(hands["2"]) || !Array.isArray(hands["3"])) {
    throw new DeserializationError("Invalid handsBySeat structure");
  }

  const captured = obj.capturedCardIdsBySeat as Record<string, unknown> | undefined;
  if (!captured || typeof captured !== "object" || !Array.isArray(captured["0"]) || !Array.isArray(captured["1"]) || !Array.isArray(captured["2"]) || !Array.isArray(captured["3"])) {
    throw new DeserializationError("Invalid capturedCardIdsBySeat structure");
  }

  if (!Array.isArray(obj.deck) || !Array.isArray(obj.tableCardIds)) {
    throw new DeserializationError("Deck and tableCardIds must be arrays");
  }

  const scores = obj.matchScoreByTeam as Record<string, unknown> | undefined;
  if (!scores || typeof scores["0"] !== "number" || typeof scores["1"] !== "number") {
    throw new DeserializationError("Invalid matchScoreByTeam structure");
  }

  const nineDinari = obj.nineDinariCountByTeam as Record<string, unknown> | undefined;
  const nineDinariCountByTeam = {
    0: typeof nineDinari?.["0"] === "number" ? Number(nineDinari["0"]) : 0,
    1: typeof nineDinari?.["1"] === "number" ? Number(nineDinari["1"]) : 0,
  };

  const gameMode: GameMode = obj.gameMode === "1v1" ? "1v1" : "2v2";

  const state: GameState = {
    matchId: obj.matchId,
    gameMode,
    rulesVersion: obj.rulesVersion,
    stateVersion: obj.stateVersion,
    phase: obj.phase as GamePhase,
    targetScore: obj.targetScore,
    roundNumber: obj.roundNumber,
    dealNumber: obj.dealNumber as 1 | 2 | 3 | 4 | 5 | 6,
    turnNumberInDeal: Number(obj.turnNumberInDeal) || 0,
    totalTurnsPlayedInRound: Number(obj.totalTurnsPlayedInRound) || 0,
    dealerSeat: dealerSeat as Seat,
    turnSeat: turnSeat as Seat,
    lastSuccessfulCaptureSeat:
      obj.lastSuccessfulCaptureSeat === 0 ||
      obj.lastSuccessfulCaptureSeat === 1 ||
      obj.lastSuccessfulCaptureSeat === 2 ||
      obj.lastSuccessfulCaptureSeat === 3
        ? (obj.lastSuccessfulCaptureSeat as Seat)
        : null,
    deck: obj.deck as CardId[],
    handsBySeat: {
      0: hands["0"] as CardId[],
      1: hands["1"] as CardId[],
      2: hands["2"] as CardId[],
      3: hands["3"] as CardId[],
    },
    tableCardIds: obj.tableCardIds as CardId[],
    capturedCardIdsBySeat: {
      0: captured["0"] as CardId[],
      1: captured["1"] as CardId[],
      2: captured["2"] as CardId[],
      3: captured["3"] as CardId[],
    },
    shkebasInCurrentRound: Array.isArray(obj.shkebasInCurrentRound)
      ? (obj.shkebasInCurrentRound as any[])
      : [],
    matchScoreByTeam: {
      0: Number(scores["0"]),
      1: Number(scores["1"]),
    },
    nineDinariCountByTeam,
    roundScoreHistory: Array.isArray(obj.roundScoreHistory)
      ? (obj.roundScoreHistory as any[])
      : [],
    winnerTeam:
      obj.winnerTeam === 0 || obj.winnerTeam === 1
        ? (obj.winnerTeam as Team)
        : null,
  };

  // Assert state integrity invariants (40 cards total, no duplicate cards, etc.)
  assertStateInvariants(state);

  return state;
}
