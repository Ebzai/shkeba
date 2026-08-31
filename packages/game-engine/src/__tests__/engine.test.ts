import { describe, it, expect } from "vitest";
import {
  createMatch,
  applyPlayCardAction,
  startNextRound,
  toPlayerView,
} from "../engine.js";
import { getLegalCaptures } from "../logic/captures.js";
import { GameEngineError } from "../types/errors.js";
import { validateStateInvariants } from "../logic/invariants.js";

describe("7. Engine Operations, Invariants & Full Flow", () => {
  it("Test 6 & 7 & 8: Turn order, wrong turn rejection, and card not in hand rejection", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });

    // Initial dealer is 0, so first player is (0 + 1) % 4 = 1
    expect(state.dealerSeat).toBe(0);
    expect(state.turnSeat).toBe(1);

    // Player 0 tries to play out of turn -> NOT_YOUR_TURN
    expect(() =>
      applyPlayCardAction(state, {
        seat: 0,
        cardId: state.handsBySeat[0][0],
        selectedTableCardIds: [],
        expectedStateVersion: state.stateVersion,
      })
    ).toThrowError(/NOT_YOUR_TURN/i);

    // Player 1 tries to play a card that is not in their hand -> CARD_NOT_IN_HAND
    const notInHandCard = state.handsBySeat[0][0]; // in player 0's hand
    expect(() =>
      applyPlayCardAction(state, {
        seat: 1,
        cardId: notInHandCard,
        selectedTableCardIds: [],
        expectedStateVersion: state.stateVersion,
      })
    ).toThrowError(/CARD_NOT_IN_HAND/i);
  });

  it("Test 34: Stale stateVersion is rejected", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });
    const currentSeat = state.turnSeat;
    const cardToPlay = state.handsBySeat[currentSeat][0];

    expect(() =>
      applyPlayCardAction(state, {
        seat: currentSeat,
        cardId: cardToPlay,
        selectedTableCardIds: [],
        expectedStateVersion: state.stateVersion - 1, // Stale version!
      })
    ).toThrowError(/INVALID_STATE_VERSION/i);
  });

  it("Test 33: State invariants hold true across actions (total cards = 40, no duplicates)", () => {
    let { state } = createMatch({ initialDealerSeat: 0 });
    expect(validateStateInvariants(state)).toHaveLength(0);

    // Play a valid drop/capture
    const seat = state.turnSeat;
    const card = state.handsBySeat[seat][0];
    const legal = getLegalCaptures(card, state.tableCardIds);

    const { events, state: newState } = applyPlayCardAction(state, {
      seat,
      cardId: card,
      selectedTableCardIds: legal[0].cardIds,
      expectedStateVersion: state.stateVersion,
    });

    expect(events.length).toBeGreaterThan(0);
    expect(validateStateInvariants(newState)).toHaveLength(0);
    expect(newState.stateVersion).toBe(state.stateVersion + 1);
  });

  it("Test 16 & 17: Full deterministic round execution, last capture tracking, and table sweep", () => {
    let { state } = createMatch({ initialDealerSeat: 0 });

    // Play through all 36 player turns of the round (3 deals x 12 cards)
    for (let turn = 0; turn < 36; turn++) {
      expect(state.phase).toBe("PLAYING");
      const seat = state.turnSeat;
      const card = state.handsBySeat[seat][0];

      // Find first legal move
      const tableCards = state.tableCardIds;
      const legal = getLegalCaptures(card, tableCards);
      const chosenCapture = legal[0].cardIds;

      const res = applyPlayCardAction(state, {
        seat,
        cardId: card,
        selectedTableCardIds: chosenCapture,
        expectedStateVersion: state.stateVersion,
      });

      state = res.state;
    }

    // After 40 cards, round is completed!
    expect(state.phase === "ROUND_ENDED" || state.phase === "MATCH_FINISHED").toBe(true);
    expect(state.roundScoreHistory).toHaveLength(1);
    // Table is completely swept and empty
    expect(state.tableCardIds).toHaveLength(0);

    // Invariants remain 100% valid
    expect(validateStateInvariants(state)).toHaveLength(0);

    // If round ended, starting next round works cleanly
    if (state.phase === "ROUND_ENDED") {
      const nextRoundRes = startNextRound(state);
      expect(nextRoundRes.state.roundNumber).toBe(2);
      expect(nextRoundRes.state.phase).toBe("PLAYING");
      expect(validateStateInvariants(nextRoundRes.state)).toHaveLength(0);
    }
  });

  it("PlayerView filters other players private hands and masks deck order", () => {
    const { state } = createMatch({ initialDealerSeat: 0 });
    const view0 = toPlayerView(state, 0);

    expect(view0.mySeat).toBe(0);
    expect(view0.myTeam).toBe(0);
    expect(view0.myHand).toHaveLength(3);
    expect(view0.handCountsBySeat[1]).toBe(3);
    expect(view0.handCountsBySeat[2]).toBe(3);
    expect(view0.handCountsBySeat[3]).toBe(3);
    expect(view0.deckCount).toBe(24);
  });
});
