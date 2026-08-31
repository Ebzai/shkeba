import type { CardId } from "../types/card.js";
import { getCardValue } from "../types/card.js";
import { GameEngineError } from "../types/errors.js";

export type CaptureType = "MATCHING" | "SUM" | "DROP";

export interface LegalCaptureOption {
  readonly type: CaptureType;
  readonly cardIds: readonly CardId[];
}

export interface ValidatedCaptureResult {
  readonly type: CaptureType;
  readonly capturedCardIds: readonly CardId[];
}

/**
 * Finds all subset combinations of table cards whose values sum up to targetSum.
 */
function findSumCombinations(
  tableCards: readonly CardId[],
  targetSum: number
): CardId[][] {
  const results: CardId[][] = [];

  function backtrack(
    startIndex: number,
    currentSum: number,
    currentCombo: CardId[]
  ) {
    if (currentSum === targetSum) {
      // Sum capture must involve at least 2 cards
      if (currentCombo.length >= 2) {
        results.push([...currentCombo]);
      }
      return;
    }
    if (currentSum > targetSum) {
      return;
    }

    for (let i = startIndex; i < tableCards.length; i++) {
      const card = tableCards[i];
      const val = getCardValue(card);
      currentCombo.push(card);
      backtrack(i + 1, currentSum + val, currentCombo);
      currentCombo.pop();
    }
  }

  backtrack(0, 0, []);
  return results;
}

/**
 * Computes all strictly legal capture options for a card played on the current table.
 * Adheres strictly to Capture Priority:
 * 1. Matching Capture: If any table card has matching value, player MUST capture exactly ONE matching card.
 * 2. Sum Capture: If and only if no matching card exists, player MAY capture combinations summing to the card value.
 * 3. Drop: If no matching card and no sum combination exists, card must be dropped on table (empty capture).
 */
export function getLegalCaptures(
  playedCardId: CardId,
  tableCardIds: readonly CardId[]
): LegalCaptureOption[] {
  const playedValue = getCardValue(playedCardId);

  // 1. Priority: Check for Matching Cards on the table
  const matchingCards = tableCardIds.filter(
    (id) => getCardValue(id) === playedValue
  );

  if (matchingCards.length > 0) {
    // Each matching card is an individual legal capture option of exactly 1 card
    return matchingCards.map((matchingCardId) => ({
      type: "MATCHING",
      cardIds: [matchingCardId],
    }));
  }

  // 2. Priority: If no matching card exists, search for valid sum combinations
  const sumCombinations = findSumCombinations(tableCardIds, playedValue);
  if (sumCombinations.length > 0) {
    return sumCombinations.map((combo) => ({
      type: "SUM",
      cardIds: combo,
    }));
  }

  // 3. Drop: No capture possible
  return [
    {
      type: "DROP",
      cardIds: [],
    },
  ];
}

/**
 * Validates the player's selected capture according to strict priority rules.
 * Throws GameEngineError if the selection is illegal.
 */
export function validateCaptureSelection(
  playedCardId: CardId,
  selectedTableCardIds: readonly CardId[],
  tableCardIds: readonly CardId[]
): ValidatedCaptureResult {
  // Ensure all selected cards actually exist on the table
  const tableSet = new Set(tableCardIds);
  for (const id of selectedTableCardIds) {
    if (!tableSet.has(id)) {
      throw new GameEngineError(
        "CARD_NOT_ON_TABLE",
        `Selected card ${id} is not currently on the table.`
      );
    }
  }

  // Ensure no duplicate cards in selection
  const selectedSet = new Set(selectedTableCardIds);
  if (selectedSet.size !== selectedTableCardIds.length) {
    throw new GameEngineError(
      "INVALID_CAPTURE",
      "Selected table cards contain duplicates."
    );
  }

  const legalOptions = getLegalCaptures(playedCardId, tableCardIds);

  // If the only legal option is DROP
  if (legalOptions.length === 1 && legalOptions[0].type === "DROP") {
    if (selectedTableCardIds.length > 0) {
      throw new GameEngineError(
        "INVALID_CAPTURE",
        "No legal capture is available for this card on the table; card must be placed on the table."
      );
    }
    return {
      type: "DROP",
      capturedCardIds: [],
    };
  }

  // If a capture was required, player cannot choose empty selection
  if (selectedTableCardIds.length === 0) {
    const hasMatching = legalOptions.some((opt) => opt.type === "MATCHING");
    if (hasMatching) {
      throw new GameEngineError(
        "MATCHING_CAPTURE_REQUIRED",
        "A matching card exists on the table; you must capture a matching card."
      );
    }
    throw new GameEngineError(
      "INVALID_CAPTURE",
      "A legal sum capture exists on the table; you cannot drop the card."
    );
  }

  // Check if selection matches one of the legal options
  const matchingLegalOption = legalOptions.find((opt) => {
    if (opt.cardIds.length !== selectedTableCardIds.length) return false;
    const optSet = new Set(opt.cardIds);
    return selectedTableCardIds.every((id) => optSet.has(id));
  });

  if (!matchingLegalOption) {
    const hasMatching = legalOptions.some((opt) => opt.type === "MATCHING");
    if (hasMatching) {
      throw new GameEngineError(
        "MATCHING_CAPTURE_REQUIRED",
        "A matching card exists on the table. You must capture exactly one matching card."
      );
    }

    const playedValue = getCardValue(playedCardId);
    const selectedSum = selectedTableCardIds.reduce(
      (sum, id) => sum + getCardValue(id),
      0
    );
    if (selectedSum !== playedValue) {
      throw new GameEngineError(
        "INVALID_SUM",
        `Selected cards sum (${selectedSum}) does not equal played card value (${playedValue}).`
      );
    }

    throw new GameEngineError(
      "INVALID_CAPTURE",
      "Selected table cards do not form a valid legal capture combination."
    );
  }

  return {
    type: matchingLegalOption.type,
    capturedCardIds: matchingLegalOption.cardIds,
  };
}
