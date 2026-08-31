import { describe, it, expect } from "vitest";
import { createMatch, applyPlayCardAction, getLegalCaptures } from "@shkeba/game-engine";
import {
  serializeGameState,
  deserializeGameState,
  EXPECTED_RULES_VERSION,
  SerializationError,
  DeserializationError,
} from "../persistence/serializer.js";

describe("Authoritative GameState Serialization & Invariants", () => {
  it("serializes and deserializes a fresh match state with 100% fidelity", () => {
    const match = createMatch({ matchId: "match-test-1", initialDealerSeat: 0 });
    const serialized = serializeGameState(match.state);
    const deserialized = deserializeGameState(serialized);

    expect(deserialized.matchId).toBe("match-test-1");
    expect(deserialized.rulesVersion).toBe(EXPECTED_RULES_VERSION);
    expect(deserialized.stateVersion).toBe(1);
    expect(deserialized.phase).toBe("PLAYING");
    expect(deserialized.dealNumber).toBe(1);
    expect(deserialized.dealerSeat).toBe(0);
    expect(deserialized.turnSeat).toBe(1);

    // Verify 40-card deck invariant preserved
    const totalCards =
      deserialized.deck.length +
      deserialized.handsBySeat[0].length +
      deserialized.handsBySeat[1].length +
      deserialized.handsBySeat[2].length +
      deserialized.handsBySeat[3].length +
      deserialized.tableCardIds.length +
      deserialized.capturedCardIdsBySeat[0].length +
      deserialized.capturedCardIdsBySeat[1].length +
      deserialized.capturedCardIdsBySeat[2].length +
      deserialized.capturedCardIdsBySeat[3].length;

    expect(totalCards).toBe(40);
  });

  it("preserves state after card actions and maintains versioning", () => {
    const match = createMatch({ matchId: "match-action-1", initialDealerSeat: 0 });
    const turnSeat = match.state.turnSeat;
    const cardToPlay = match.state.handsBySeat[turnSeat][0];
    const legalCaptures = getLegalCaptures(cardToPlay, match.state.tableCardIds);
    const selectedCards = legalCaptures[0].cardIds;

    const actionResult = applyPlayCardAction(match.state, {
      seat: turnSeat,
      cardId: cardToPlay,
      selectedTableCardIds: selectedCards,
      expectedStateVersion: match.state.stateVersion,
      clientActionId: "action-100",
    });

    const serialized = serializeGameState(actionResult.state);
    const deserialized = deserializeGameState(serialized);

    expect(deserialized.stateVersion).toBe(2);
    expect(deserialized.turnNumberInDeal).toBe(1);
    expect(deserialized.totalTurnsPlayedInRound).toBe(1);
  });

  it("rejects deserializing snapshots with mismatched rulesVersion", () => {
    const match = createMatch({ matchId: "match-rules-test", initialDealerSeat: 0 });
    const serialized = serializeGameState(match.state);
    (serialized as any).rulesVersion = "2.0.0-incompatible";

    expect(() => deserializeGameState(serialized)).toThrow(DeserializationError);
  });

  it("rejects deserializing corrupted state with invalid total cards", () => {
    const match = createMatch({ matchId: "match-corrupt-test", initialDealerSeat: 0 });
    const serialized = serializeGameState(match.state);
    // Remove a card from table to violate 40-card invariant
    (serialized as any).tableCardIds = [];

    expect(() => deserializeGameState(serialized)).toThrow();
  });

  it("rejects invalid stateVersion or missing matchId", () => {
    const match = createMatch({ matchId: "match-invalid", initialDealerSeat: 0 });
    const serialized = serializeGameState(match.state);

    const corruptVersion = { ...serialized, stateVersion: -5 };
    expect(() => deserializeGameState(corruptVersion)).toThrow(DeserializationError);

    const missingMatchId = { ...serialized, matchId: "" };
    expect(() => deserializeGameState(missingMatchId)).toThrow(DeserializationError);
  });
});
