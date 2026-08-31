import { describe, it, expect } from "vitest";
import {
  createMatch,
  applyPlayCardAction,
  startNextRound,
  toPlayerView,
  getLegalMoves,
} from "../engine.js";
import { executeDeal } from "../logic/deals.js";
import { determineNextDealer } from "../logic/dealer.js";
import { createStandardDeck } from "../logic/deck.js";
import { assertStateInvariants } from "../logic/invariants.js";
import type { CardId } from "../types/card.js";
import type { GameState, Seat } from "../types/state.js";

describe("1v1 Game Mode Engine Tests", () => {
  it("creates a 1v1 match correctly with 2 active players and 4 table cards", () => {
    const { state, events } = createMatch({ gameMode: "1v1", initialDealerSeat: 0 });

    expect(state.gameMode).toBe("1v1");
    expect(state.dealerSeat).toBe(0);
    expect(state.turnSeat).toBe(1); // Seat 1 acts first when Seat 0 is dealer
    expect(state.dealNumber).toBe(1);
    expect(state.tableCardIds.length).toBe(4);
    expect(state.handsBySeat[0].length).toBe(3);
    expect(state.handsBySeat[1].length).toBe(3);
    expect(state.handsBySeat[2].length).toBe(0);
    expect(state.handsBySeat[3].length).toBe(0);
    expect(state.deck.length).toBe(30); // 40 - 4 - 6 = 30
    expect(state.nineDinariCountByTeam).toEqual({ 0: 0, 1: 0 });

    assertStateInvariants(state);
    expect(events.some((e) => e.type === "DEAL_STARTED")).toBe(true);
  });

  it("handles 1v1 deal math: exact 6 deals, 6 turns per deal, 40 cards total", () => {
    const standardDeck = createStandardDeck();
    let remainingDeck: CardId[] = [...standardDeck];
    let tableCards: CardId[] = [];

    // Deal 1: 4 to table, 3 to each of 2 players
    const deal1 = executeDeal(remainingDeck, tableCards, 0, 1, "1v1");
    expect(deal1.tableCardIds.length).toBe(4);
    expect(deal1.handsBySeat[0].length).toBe(3);
    expect(deal1.handsBySeat[1].length).toBe(3);
    expect(deal1.remainingDeck.length).toBe(30);
    remainingDeck = [...deal1.remainingDeck];
    tableCards = [...deal1.tableCardIds];

    // Deals 2 to 6: 3 to each player, 0 to table
    for (let d = 2; d <= 6; d++) {
      const deal = executeDeal(remainingDeck, tableCards, 0, d as 2 | 3 | 4 | 5 | 6, "1v1");
      expect(deal.handsBySeat[0].length).toBe(3);
      expect(deal.handsBySeat[1].length).toBe(3);
      expect(deal.handsBySeat[2].length).toBe(0);
      expect(deal.handsBySeat[3].length).toBe(0);
      expect(deal.tableCardIds.length).toBe(4);
      remainingDeck = [...deal.remainingDeck];
      tableCards = [...deal.tableCardIds];
      expect(remainingDeck.length).toBe(30 - (d - 1) * 6);
    }

    expect(remainingDeck.length).toBe(0);
  });

  it("alternates turns correctly between Seat 0 and Seat 1 in 1v1", () => {
    // Table has ranks 7, 8, 9, 10 -> values 7, 8, 9, 10
    // Seat 1 has rank 1 (koba-1) -> value 1 cannot match or sum to 7..10 -> valid drop!
    const customDeck: CardId[] = [
      "spati-7", "spati-jack", "spati-queen", "spati-king", // Table cards (Deal 1)
      "koba-1", "koba-2", "koba-3",                         // Seat 1 hand (first to act)
      "syoof-1", "syoof-2", "syoof-3",                      // Seat 0 hand
      // remaining 30 cards
      ...createStandardDeck().filter(
        (c) =>
          !["spati-7", "spati-jack", "spati-queen", "spati-king", "koba-1", "koba-2", "koba-3", "syoof-1", "syoof-2", "syoof-3"].includes(c)
      ),
    ];

    let { state } = createMatch({ gameMode: "1v1", initialDealerSeat: 0, customDeck });
    expect(state.turnSeat).toBe(1);

    // Seat 1 plays koba-1 (drop on table)
    const res1 = applyPlayCardAction(state, {
      seat: 1,
      cardId: "koba-1",
      selectedTableCardIds: [],
      expectedStateVersion: state.stateVersion,
    });
    state = res1.state;
    expect(state.turnSeat).toBe(0);
    expect(state.handsBySeat[1].length).toBe(2);

    // Seat 0 plays syoof-1 (matching koba-1 on table)
    const res2 = applyPlayCardAction(state, {
      seat: 0,
      cardId: "syoof-1",
      selectedTableCardIds: ["koba-1"],
      expectedStateVersion: state.stateVersion,
    });
    state = res2.state;
    expect(state.turnSeat).toBe(1);
    expect(state.handsBySeat[0].length).toBe(2);
    expect(state.capturedCardIdsBySeat[0]).toContain("syoof-1");
    expect(state.capturedCardIdsBySeat[0]).toContain("koba-1");
  });

  it("rotates dealer properly in 1v1 mode", () => {
    // 1. Tie rotates dealer
    const tieDealer = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 5,
      team1RoundPoints: 5,
      mode: "1v1",
    });
    expect(tieDealer).toBe(1);

    // 2. Losing team deals: Team 0 scored 3, Team 1 scored 7 -> Team 0 lost -> Seat 0 deals
    const loserDeals0 = determineNextDealer({
      currentDealerSeat: 1,
      team0RoundPoints: 3,
      team1RoundPoints: 7,
      mode: "1v1",
    });
    expect(loserDeals0).toBe(0);

    // 3. Team 1 lost -> Seat 1 deals
    const loserDeals1 = determineNextDealer({
      currentDealerSeat: 0,
      team0RoundPoints: 8,
      team1RoundPoints: 2,
      mode: "1v1",
    });
    expect(loserDeals1).toBe(1);
  });

  it("correctly generates PlayerView for 1v1 seats", () => {
    const { state } = createMatch({ gameMode: "1v1", initialDealerSeat: 0 });
    const view0 = toPlayerView(state, 0);
    const view1 = toPlayerView(state, 1);

    expect(view0.gameMode).toBe("1v1");
    expect(view0.mySeat).toBe(0);
    expect(view0.myTeam).toBe(0);
    expect(view0.isMyTurn).toBe(false);

    expect(view1.gameMode).toBe("1v1");
    expect(view1.mySeat).toBe(1);
    expect(view1.myTeam).toBe(1);
    expect(view1.isMyTurn).toBe(true);
  });
});
