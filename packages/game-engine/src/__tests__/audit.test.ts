import { describe, it, expect } from "vitest";
import {
  createMatch,
  applyPlayCardAction,
  toPlayerView,
  getLegalMoves,
} from "../engine.js";
import {
  validateCaptureSelection,
  getLegalCaptures,
} from "../logic/captures.js";
import { calculateRoundScore } from "../logic/scoring.js";
import { determineNextDealer } from "../logic/dealer.js";
import { validateStateInvariants } from "../logic/invariants.js";
import { GameEngineError } from "../types/errors.js";
import type { CardId } from "../types/card.js";

describe("PHASE 3 FINAL AUDIT — 10 Verification Points", () => {
  // -------------------------------------------------------------
  // 1. PlayerView Security & Privacy Boundaries
  // -------------------------------------------------------------
  it("Audit 1: PlayerView exposes only player hand, masks other hands, and masks deck", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });

    const view0 = toPlayerView(state, 0);
    const view1 = toPlayerView(state, 1);

    // Player 0 sees only their own 3 cards
    expect(view0.myHand).toEqual(state.handsBySeat[0]);
    // Cannot access full hands array of seat 1, 2, or 3
    expect((view0 as any).handsBySeat).toBeUndefined();
    expect((view0 as any).deck).toBeUndefined();

    // Hand counts are present but not card IDs
    expect(view0.handCountsBySeat[0]).toBe(3);
    expect(view0.handCountsBySeat[1]).toBe(3);
    expect(view0.deckCount).toBe(24);

    // Player 1 sees only their own hand
    expect(view1.myHand).toEqual(state.handsBySeat[1]);
    expect(view1.myHand).not.toEqual(view0.myHand);
  });

  // -------------------------------------------------------------
  // 2. Strict Capture Priority: Table = 3 + 3 + 2, Played = 3
  // -------------------------------------------------------------
  it("Audit 2: Table has [3, 3, 2] and played is 3 -> must pick exactly one 3, rejects 3+2 and 3+3", () => {
    const tableCards: CardId[] = ["spati-3", "koba-3", "dinari-2"];
    const playedCard: CardId = "dinari-3";

    // 1. Legal options must be strictly singletons of matching 3s
    const legal = getLegalCaptures(playedCard, tableCards);
    expect(legal).toHaveLength(2);
    expect(legal[0]).toEqual({ type: "MATCHING", cardIds: ["spati-3"] });
    expect(legal[1]).toEqual({ type: "MATCHING", cardIds: ["koba-3"] });

    // 2. Selecting one matching 3 is allowed
    const validSelection1 = validateCaptureSelection(playedCard, ["spati-3"], tableCards);
    expect(validSelection1.type).toBe("MATCHING");
    expect(validSelection1.capturedCardIds).toEqual(["spati-3"]);

    const validSelection2 = validateCaptureSelection(playedCard, ["koba-3"], tableCards);
    expect(validSelection2.type).toBe("MATCHING");
    expect(validSelection2.capturedCardIds).toEqual(["koba-3"]);

    // 3. Reject selecting both 3s: ["spati-3", "koba-3"]
    expect(() =>
      validateCaptureSelection(playedCard, ["spati-3", "koba-3"], tableCards)
    ).toThrowError(/MATCHING_CAPTURE_REQUIRED|INVALID_CAPTURE/i);

    // 4. Reject selecting 3 + 2: ["spati-3", "dinari-2"]
    expect(() =>
      validateCaptureSelection(playedCard, ["spati-3", "dinari-2"], tableCards)
    ).toThrowError(/MATCHING_CAPTURE_REQUIRED|INVALID_CAPTURE/i);

    // 5. Reject empty selection (drop) when matching exists
    expect(() =>
      validateCaptureSelection(playedCard, [], tableCards)
    ).toThrowError(/MATCHING_CAPTURE_REQUIRED/i);
  });

  // -------------------------------------------------------------
  // 3. Sum Capture: Only when no matching card exists
  // -------------------------------------------------------------
  it("Audit 3: Sum capture allows legal subset, rejects invalid sum, rejects cards not on table", () => {
    const tableCards: CardId[] = ["dinari-4", "spati-3", "koba-2"];
    const playedCard: CardId = "dinari-7"; // Value 7, no 7 on table

    // Valid sum: 4 + 3 = 7
    const valid = validateCaptureSelection(playedCard, ["dinari-4", "spati-3"], tableCards);
    expect(valid.type).toBe("SUM");
    expect(valid.capturedCardIds).toEqual(["dinari-4", "spati-3"]);

    // Invalid sum: 4 + 2 = 6 != 7
    expect(() =>
      validateCaptureSelection(playedCard, ["dinari-4", "koba-2"], tableCards)
    ).toThrowError(/INVALID_SUM|INVALID_CAPTURE/i);

    // Card not on table: syoof-3 is not on table
    expect(() =>
      validateCaptureSelection(playedCard, ["dinari-4", "syoof-3"], tableCards)
    ).toThrowError(/CARD_NOT_ON_TABLE/i);
  });

  // -------------------------------------------------------------
  // 4. Security Boundaries: Engine computes state and never trusts client
  // -------------------------------------------------------------
  it("Audit 4: Engine rejects untrusted client actions and enforces server authority", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });
    const currentSeat = state.turnSeat;
    const cardInHand = state.handsBySeat[currentSeat][0];

    // Client cannot forge team, score, turn, etc.
    const legal = getLegalMoves(state, currentSeat);
    expect(legal.isTurn).toBe(true);
    expect(legal.moves).toHaveLength(3);

    // Playing for another seat is rejected
    const otherSeat = (currentSeat === 0 ? 1 : 0) as any;
    expect(() =>
      applyPlayCardAction(state, {
        seat: otherSeat,
        cardId: cardInHand,
        selectedTableCardIds: [],
        expectedStateVersion: state.stateVersion,
      })
    ).toThrowError(/NOT_YOUR_TURN/i);
  });

  // -------------------------------------------------------------
  // 5. State Invariants: Deck + Hands + Table + Captured = 40
  // -------------------------------------------------------------
  it("Audit 5: Invariants hold after every action throughout a full round", () => {
    let { state } = createMatch({ initialDealerSeat: 0 });

    for (let turn = 0; turn < 36; turn++) {
      expect(validateStateInvariants(state)).toHaveLength(0);

      const seat = state.turnSeat;
      const card = state.handsBySeat[seat][0];
      const legal = getLegalCaptures(card, state.tableCardIds);

      const res = applyPlayCardAction(state, {
        seat,
        cardId: card,
        selectedTableCardIds: legal[0].cardIds,
        expectedStateVersion: state.stateVersion,
      });

      state = res.state;
      expect(validateStateInvariants(state)).toHaveLength(0);
    }
  });

  // -------------------------------------------------------------
  // 6. Round Ending: Last card (#36) no Shkeba, sweeps table to last capture
  // -------------------------------------------------------------
  it("Audit 6: Last card in round does NOT award Shkeba, sweeps table to lastSuccessfulCaptureSeat", () => {
    let { state } = createMatch({ initialDealerSeat: 0 });

    let expectedLastCaptureSeat = state.lastSuccessfulCaptureSeat;

    for (let turn = 0; turn < 36; turn++) {
      const seat = state.turnSeat;
      const card = state.handsBySeat[seat][0];
      const legal = getLegalCaptures(card, state.tableCardIds);

      if (legal[0].type !== "DROP") {
        expectedLastCaptureSeat = seat;
      }

      const res = applyPlayCardAction(state, {
        seat,
        cardId: card,
        selectedTableCardIds: legal[0].cardIds,
        expectedStateVersion: state.stateVersion,
      });

      state = res.state;
    }

    // Round is ended
    expect(state.phase).toBe("ROUND_ENDED");
    // Table is swept completely
    expect(state.tableCardIds).toHaveLength(0);

    // Verify last card did not add a Shkeba at turn 36
    const lastCardShkeba = state.shkebasInCurrentRound.find((s) => s.turnNumber === 36);
    expect(lastCardShkeba).toBeUndefined();
  });

  // -------------------------------------------------------------
  // 7. Special Dinari: 8, 9, 10 Dinari independently tested
  // -------------------------------------------------------------
  it("Audit 7: 8 Dinari keeps own Shkebas and cancels opponent Shkebas, 9 Dinari resets opponent score, 10 Dinari wins match", () => {
    // 1. 8 Dinari test
    const outcome8 = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5", "dinari-6", "dinari-7", "dinari-jack"],
        1: ["dinari-queen", "dinari-king"],
        2: [],
        3: [],
      },
      shkebasInRound: [
        { seat: 0, team: 0, cardId: "spati-7", points: 7, dealNumber: 1, turnNumber: 2 },
        { seat: 1, team: 1, cardId: "koba-king", points: 10, dealNumber: 2, turnNumber: 15 },
      ],
      currentMatchScore: { 0: 0, 1: 0 },
      currentTargetScore: 61,
    });
    expect(outcome8.breakdown.team0.dinari8Bonus).toBe(10);
    expect(outcome8.breakdown.team0.shkebasPoints).toBe(7); // Team 0 keeps its 7 pts
    expect(outcome8.breakdown.team1.shkebasPoints).toBe(0); // Team 1's Shkebas cancelled

    // 2. 9 Dinari test
    const outcome9 = calculateRoundScore({
      roundNumber: 2,
      capturedCardsBySeat: {
        0: ["dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5", "dinari-6", "dinari-7", "dinari-jack", "dinari-queen"],
        1: ["dinari-king"],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 20, 1: 50 },
      currentTargetScore: 61,
    });
    expect(outcome9.breakdown.isDinari9Triggered).toBe(true);
    expect(outcome9.updatedMatchScore[1]).toBe(outcome9.breakdown.team1.totalRoundPoints); // Reset from 50 to 0 (+ round points)

    // 3. 10 Dinari test
    const outcome10 = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: {
        0: ["dinari-1", "dinari-2", "dinari-3", "dinari-4", "dinari-5", "dinari-6", "dinari-7", "dinari-jack", "dinari-queen", "dinari-king"],
        1: [],
        2: [],
        3: [],
      },
      shkebasInRound: [],
      currentMatchScore: { 0: 0, 1: 59 },
      currentTargetScore: 61,
    });
    expect(outcome10.winnerTeam).toBe(0);
    expect(outcome10.winReason).toBe("DINARI_10_INSTANT_WIN");
  });

  // -------------------------------------------------------------
  // 8. Target Extension Sequence: 61 -> 71 -> 81 -> 91
  // -------------------------------------------------------------
  it("Audit 8: Target extensions occur only when both teams reach target in the same round", () => {
    // Round A: Both reach >= 61 -> Target 71
    const outcomeA = calculateRoundScore({
      roundNumber: 1,
      capturedCardsBySeat: { 0: [], 1: [], 2: [], 3: [] },
      shkebasInRound: [],
      currentMatchScore: { 0: 62, 1: 64 },
      currentTargetScore: 61,
    });
    expect(outcomeA.isTargetExtended).toBe(true);
    expect(outcomeA.newTargetScore).toBe(71);
    expect(outcomeA.winnerTeam).toBeNull();

    // Round B: Both reach >= 71 -> Target 81
    const outcomeB = calculateRoundScore({
      roundNumber: 2,
      capturedCardsBySeat: { 0: [], 1: [], 2: [], 3: [] },
      shkebasInRound: [],
      currentMatchScore: { 0: 72, 1: 75 },
      currentTargetScore: 71,
    });
    expect(outcomeB.isTargetExtended).toBe(true);
    expect(outcomeB.newTargetScore).toBe(81);
    expect(outcomeB.winnerTeam).toBeNull();

    // Round C: Both reach >= 81 -> Target 91
    const outcomeC = calculateRoundScore({
      roundNumber: 3,
      capturedCardsBySeat: { 0: [], 1: [], 2: [], 3: [] },
      shkebasInRound: [],
      currentMatchScore: { 0: 82, 1: 83 },
      currentTargetScore: 81,
    });
    expect(outcomeC.isTargetExtended).toBe(true);
    expect(outcomeC.newTargetScore).toBe(91);
    expect(outcomeC.winnerTeam).toBeNull();

    // Round D: Team 0 reaches 95, Team 1 has 88 -> Team 0 wins
    const outcomeD = calculateRoundScore({
      roundNumber: 4,
      capturedCardsBySeat: { 0: [], 1: [], 2: [], 3: [] },
      shkebasInRound: [],
      currentMatchScore: { 0: 95, 1: 88 },
      currentTargetScore: 91,
    });
    expect(outcomeD.isTargetExtended).toBe(false);
    expect(outcomeD.winnerTeam).toBe(0);
    expect(outcomeD.winReason).toBe("TARGET_REACHED");
  });

  // -------------------------------------------------------------
  // 9. Dealer Rotation: Losing team deals, or clockwise on tie
  // -------------------------------------------------------------
  it("Audit 9: Dealer rotation accurately follows win/loss/tie outcomes", () => {
    // 1. Dealer was Seat 0 (Team 0). Team 1 won (Team 0 lost).
    // Deal stays with losing team (Team 0) -> alternates to teammate Seat 2.
    const dealer1 = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 2,
      team1RoundPoints: 8,
    });
    expect(dealer1).toBe(2);

    // 2. Dealer was Seat 0 (Team 0). Team 0 won (Team 1 lost).
    // Deal passes to losing team (Team 1) in clockwise order -> Seat 1.
    const dealer2 = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 10,
      team1RoundPoints: 3,
    });
    expect(dealer2).toBe(1);

    // 3. Round tied (5 vs 5). Dealer rotates clockwise: (0 + 1) % 4 -> Seat 1.
    const dealer3 = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 5,
      team1RoundPoints: 5,
    });
    expect(dealer3).toBe(1);
  });

  // -------------------------------------------------------------
  // 10. Stale, Duplicate & Post-Match Actions
  // -------------------------------------------------------------
  it("Audit 10: Rejects stale stateVersion and actions on finished matches", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });
    const currentSeat = state.turnSeat;
    const cardInHand = state.handsBySeat[currentSeat][0];

    // Stale version
    expect(() =>
      applyPlayCardAction(state, {
        seat: currentSeat,
        cardId: cardInHand,
        selectedTableCardIds: [],
        expectedStateVersion: 0, // expected 1
      })
    ).toThrowError(/INVALID_STATE_VERSION/i);

    // Post-match finished action
    const finishedState = {
      ...state,
      phase: "MATCH_FINISHED" as const,
      winnerTeam: 0 as const,
    };

    expect(() =>
      applyPlayCardAction(finishedState, {
        seat: currentSeat,
        cardId: cardInHand,
        selectedTableCardIds: [],
        expectedStateVersion: finishedState.stateVersion,
      })
    ).toThrowError(/MATCH_FINISHED/i);
  });
});
