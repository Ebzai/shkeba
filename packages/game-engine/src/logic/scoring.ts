import type { CardId } from "../types/card.js";
import { getCardRank, getCardSuit } from "../types/card.js";
import type {
  Team,
  RoundScoreBreakdown,
  RoundScoreDetail,
  ShkebaEventRecord,
} from "../types/state.js";

export interface CalculateRoundScoreParams {
  readonly roundNumber: number;
  readonly capturedCardsBySeat: {
    readonly 0: readonly CardId[];
    readonly 1: readonly CardId[];
    readonly 2: readonly CardId[];
    readonly 3: readonly CardId[];
  };
  readonly shkebasInRound: readonly ShkebaEventRecord[];
  readonly currentMatchScore: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly currentTargetScore: number;
  readonly currentNineDinariCount?: {
    readonly 0: number;
    readonly 1: number;
  };
}

export interface ScoreCalculationOutcome {
  readonly breakdown: RoundScoreBreakdown;
  readonly updatedMatchScore: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly updatedNineDinariCount: {
    readonly 0: number;
    readonly 1: number;
  };
  readonly newTargetScore: number;
  readonly isTargetExtended: boolean;
  readonly winnerTeam: Team | null;
  readonly winReason:
    | "TARGET_REACHED"
    | "DINARI_10_INSTANT_WIN"
    | "TWO_SAFIRA_INSTANT_WIN"
    | null;
}

/**
 * Calculates the score breakdown for a completed round and updates match score.
 */
export function calculateRoundScore(
  params: CalculateRoundScoreParams
): ScoreCalculationOutcome {
  const {
    roundNumber,
    capturedCardsBySeat,
    shkebasInRound,
    currentMatchScore,
    currentTargetScore,
    currentNineDinariCount = { 0: 0, 1: 0 },
  } = params;

  // Combine captured cards by team
  const team0Cards = [
    ...capturedCardsBySeat[0],
    ...capturedCardsBySeat[2],
  ];
  const team1Cards = [
    ...capturedCardsBySeat[1],
    ...capturedCardsBySeat[3],
  ];

  // 1. Cards Count Condition (كارطة)
  const team0CardsCount = team0Cards.length;
  const team1CardsCount = team1Cards.length;
  let team0CardsPt = 0;
  let team1CardsPt = 0;
  if (team0CardsCount > 20) team0CardsPt = 1;
  else if (team1CardsCount > 20) team1CardsPt = 1;

  // 2. Dinari Count Condition (ديناري)
  const team0DinariCards = team0Cards.filter((c) => getCardSuit(c) === "dinari");
  const team1DinariCards = team1Cards.filter((c) => getCardSuit(c) === "dinari");
  const team0DinariCount = team0DinariCards.length;
  const team1DinariCount = team1DinariCards.length;
  let team0DinariPt = 0;
  let team1DinariPt = 0;
  if (team0DinariCount > 5) team0DinariPt = 1;
  else if (team1DinariCount > 5) team1DinariPt = 1;

  // 3. Seven Dinari Condition (السبعة الحية)
  const team0Has7Dinari = team0Cards.includes("dinari-7");
  const team1Has7Dinari = team1Cards.includes("dinari-7");
  let team0SevenDinariPt = team0Has7Dinari ? 1 : 0;
  let team1SevenDinariPt = team1Has7Dinari ? 1 : 0;

  // 4. Barmeela Condition (البرميلة)
  const team0Sevens = team0Cards.filter((c) => getCardRank(c) === "7").length;
  const team1Sevens = team1Cards.filter((c) => getCardRank(c) === "7").length;
  const team0Sixes = team0Cards.filter((c) => getCardRank(c) === "6").length;
  const team1Sixes = team1Cards.filter((c) => getCardRank(c) === "6").length;

  let team0BarmeelaPt = 0;
  let team1BarmeelaPt = 0;
  if (team0Sevens >= 3) {
    team0BarmeelaPt = 1;
  } else if (team1Sevens >= 3) {
    team1BarmeelaPt = 1;
  } else if (team0Sevens === 2 && team1Sevens === 2) {
    // Alternative condition: 2 Sevens + strictly >= 3 Sixes
    if (team0Sixes >= 3) {
      team0BarmeelaPt = 1;
    } else if (team1Sixes >= 3) {
      team1BarmeelaPt = 1;
    }
  }

  // 5. Special Dinari Rules (8, 9, 10 Dinari)
  const isTeam0Dinari8 = team0DinariCount === 8;
  const isTeam1Dinari8 = team1DinariCount === 8;
  const isDinari8Triggered = isTeam0Dinari8 || isTeam1Dinari8;

  const isTeam0Dinari9 = team0DinariCount === 9;
  const isTeam1Dinari9 = team1DinariCount === 9;
  const isDinari9Triggered = isTeam0Dinari9 || isTeam1Dinari9;
  const dinari9Team: Team | null = isTeam0Dinari9 ? 0 : isTeam1Dinari9 ? 1 : null;

  const isTeam0Dinari10 = team0DinariCount === 10;
  const isTeam1Dinari10 = team1DinariCount === 10;
  const isDinari10Triggered = isTeam0Dinari10 || isTeam1Dinari10;
  const dinari10Team: Team | null = isTeam0Dinari10 ? 0 : isTeam1Dinari10 ? 1 : null;

  // 8 Dinari: 10 points instead of 1 Dinari point.
  // The team with 8 Dinari keeps its points (4 laws & Shkebas), while the opponent team's points (4 laws & Shkebas) are cancelled (0).
  let team0Dinari8Bonus = 0;
  let team1Dinari8Bonus = 0;
  if (isTeam0Dinari8) {
    team0DinariPt = 0; // replaced by 10 points
    team0Dinari8Bonus = 10;
    // Cancel all basic 4 laws points for opponent (Team 1)
    team1CardsPt = 0;
    team1DinariPt = 0;
    team1SevenDinariPt = 0;
    team1BarmeelaPt = 0;
  }
  if (isTeam1Dinari8) {
    team1DinariPt = 0; // replaced by 10 points
    team1Dinari8Bonus = 10;
    // Cancel all basic 4 laws points for opponent (Team 0)
    team0CardsPt = 0;
    team0DinariPt = 0;
    team0SevenDinariPt = 0;
    team0BarmeelaPt = 0;
  }

  // 6. Shkebas calculation
  // If team 1 has 8 Dinari, team 0's Shkebas are cancelled (0). Team 1 keeps its Shkebas.
  // If team 0 has 8 Dinari, team 1's Shkebas are cancelled (0). Team 0 keeps its Shkebas.
  const team0Shkebas = shkebasInRound.filter((s) => s.team === 0);
  const team1Shkebas = shkebasInRound.filter((s) => s.team === 1);

  const team0ShkebaPointsRaw = team0Shkebas.reduce((sum, s) => sum + s.points, 0);
  const team1ShkebaPointsRaw = team1Shkebas.reduce((sum, s) => sum + s.points, 0);

  const team0ShkebaPoints = isTeam1Dinari8 ? 0 : team0ShkebaPointsRaw;
  const team1ShkebaPoints = isTeam0Dinari8 ? 0 : team1ShkebaPointsRaw;

  // Total points for this round
  const team0Total =
    team0CardsPt +
    team0DinariPt +
    team0SevenDinariPt +
    team0BarmeelaPt +
    team0Dinari8Bonus +
    team0ShkebaPoints;

  const team1Total =
    team1CardsPt +
    team1DinariPt +
    team1SevenDinariPt +
    team1BarmeelaPt +
    team1Dinari8Bonus +
    team1ShkebaPoints;

  // 7. Two Safira / Tasfeerateen 9 (9♦ - dinari-queen) Tracking
  const team0HasDinari9Card = team0Cards.includes("dinari-queen");
  const team1HasDinari9Card = team1Cards.includes("dinari-queen");

  const newNineDinariCount0 =
    (currentNineDinariCount[0] || 0) + (team0HasDinari9Card ? 1 : 0);
  const newNineDinariCount1 =
    (currentNineDinariCount[1] || 0) + (team1HasDinari9Card ? 1 : 0);

  const updatedNineDinariCount = {
    0: newNineDinariCount0,
    1: newNineDinariCount1,
  };

  const isTwoSafiraTriggered =
    newNineDinariCount0 >= 2 || newNineDinariCount1 >= 2;
  const twoSafiraTeam: Team | null =
    newNineDinariCount0 >= 2 ? 0 : newNineDinariCount1 >= 2 ? 1 : null;

  const team0Detail: RoundScoreDetail = {
    cardsCount: team0CardsCount,
    cardsPoint: team0CardsPt,
    dinariCount: team0DinariCount,
    dinariPoint: team0DinariPt,
    hasSevenDinari: team0Has7Dinari,
    sevenDinariPoint: team0SevenDinariPt,
    hasDinari9Card: team0HasDinari9Card,
    sevensCount: team0Sevens,
    sixesCount: team0Sixes,
    barmeelaPoint: team0BarmeelaPt,
    dinari8Bonus: team0Dinari8Bonus,
    shkebasCount: team0Shkebas.length,
    shkebasPoints: team0ShkebaPoints,
    totalRoundPoints: team0Total,
  };

  const team1Detail: RoundScoreDetail = {
    cardsCount: team1CardsCount,
    cardsPoint: team1CardsPt,
    dinariCount: team1DinariCount,
    dinariPoint: team1DinariPt,
    hasSevenDinari: team1Has7Dinari,
    sevenDinariPoint: team1SevenDinariPt,
    hasDinari9Card: team1HasDinari9Card,
    sevensCount: team1Sevens,
    sixesCount: team1Sixes,
    barmeelaPoint: team1BarmeelaPt,
    dinari8Bonus: team1Dinari8Bonus,
    shkebasCount: team1Shkebas.length,
    shkebasPoints: team1ShkebaPoints,
    totalRoundPoints: team1Total,
  };

  const breakdown: RoundScoreBreakdown = {
    roundNumber,
    team0: team0Detail,
    team1: team1Detail,
    isDinari9Triggered,
    dinari9Team,
    isDinari10Triggered,
    dinari10Team,
    isTwoSafiraTriggered,
    twoSafiraTeam,
  };

  // Match score update logic
  let newMatchScore0 = currentMatchScore[0];
  let newMatchScore1 = currentMatchScore[1];

  // 9 Dinari rule: Opponent's total match score reset to 0
  if (isDinari9Triggered) {
    if (dinari9Team === 0) {
      newMatchScore1 = 0;
    } else if (dinari9Team === 1) {
      newMatchScore0 = 0;
    }
  }

  newMatchScore0 += team0Total;
  newMatchScore1 += team1Total;

  // Check Two Safira Instant Win FIRST
  if (isTwoSafiraTriggered && twoSafiraTeam !== null) {
    return {
      breakdown,
      updatedMatchScore: { 0: newMatchScore0, 1: newMatchScore1 },
      updatedNineDinariCount,
      newTargetScore: currentTargetScore,
      isTargetExtended: false,
      winnerTeam: twoSafiraTeam,
      winReason: "TWO_SAFIRA_INSTANT_WIN",
    };
  }

  // 10 Dinari rule: Instant Match Win
  if (isDinari10Triggered && dinari10Team !== null) {
    return {
      breakdown,
      updatedMatchScore: { 0: newMatchScore0, 1: newMatchScore1 },
      updatedNineDinariCount,
      newTargetScore: currentTargetScore,
      isTargetExtended: false,
      winnerTeam: dinari10Team,
      winReason: "DINARI_10_INSTANT_WIN",
    };
  }

  // Target score & extension evaluation
  let newTarget = currentTargetScore;
  let isExtended = false;
  let winner: Team | null = null;
  let winReason: "TARGET_REACHED" | null = null;

  const team0Reached = newMatchScore0 >= currentTargetScore;
  const team1Reached = newMatchScore1 >= currentTargetScore;

  if (team0Reached && team1Reached) {
    // Both reached or exceeded target in the same round -> extend target by 10
    newTarget = currentTargetScore + 10;
    isExtended = true;
  } else if (team0Reached) {
    winner = 0;
    winReason = "TARGET_REACHED";
  } else if (team1Reached) {
    winner = 1;
    winReason = "TARGET_REACHED";
  }

  return {
    breakdown,
    updatedMatchScore: { 0: newMatchScore0, 1: newMatchScore1 },
    updatedNineDinariCount,
    newTargetScore: newTarget,
    isTargetExtended: isExtended,
    winnerTeam: winner,
    winReason,
  };
}
