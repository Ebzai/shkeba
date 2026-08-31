import type { Suit, Rank, CardId, Seat, Team } from "@shkeba/game-engine";

export const SUIT_NAMES_AR: Record<Suit, string> = {
  dinari: "ديناري",
  spati: "سباتي",
  koba: "كوبة",
  syoof: "سيوف",
};

export const RANK_NAMES_AR: Record<Rank, string> = {
  "1": "آس (1)",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  jack: "غلام / صبي (8)",
  queen: "فرس / خيال (9)",
  king: "شايب / ملك (10)",
};

export const SHORT_RANK_NAMES_AR: Record<Rank, string> = {
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  jack: "8",
  queen: "9",
  king: "10",
};

/**
 * Returns formatted Arabic name of a card.
 * Example: "السبعة الحية (ديناري 7)", "آس الديناري", "شايب السباتي".
 */
export function getCardDisplayNameAr(cardId: CardId): string {
  const [suitStr, rankStr] = cardId.split("-") as [Suit, Rank];
  
  if (suitStr === "dinari" && rankStr === "7") {
    return "السبعة الحية 🌟";
  }
  if (suitStr === "dinari" && rankStr === "1") {
    return "آس الديناري";
  }

  const suitName = SUIT_NAMES_AR[suitStr] || suitStr;
  const rankName = RANK_NAMES_AR[rankStr] || rankStr;
  return `${rankName} ${suitName}`;
}

/**
 * Translates relative seat to player view.
 * 0: أنت (You)
 * 1: الخصم الأيمن (Right Opponent)
 * 2: الشريك (Partner)
 * 3: الخصم الأيسر (Left Opponent)
 */
export function getRelativeSeatNameAr(seat: Seat, mySeat: Seat, mode: "1v1" | "2v2" = "2v2"): string {
  if (seat === mySeat) return "أنت";
  if (mode === "1v1") return "الخصم";
  const diff = (seat - mySeat + 4) % 4;
  if (diff === 2) return "الشريك (فريقك)";
  if (diff === 1) return "الخصم الأيمن";
  if (diff === 3) return "الخصم الأيسر";
  return `لاعب ${seat + 1}`;
}

export function getTeamNameAr(team: Team): string {
  return team === 0 ? "الفريق الأول (أخضر)" : "الفريق الثاني (أزرق)";
}

export function getDealNameAr(dealNumber: number, maxDeals: number = 3): string {
  if (maxDeals === 6) {
    if (dealNumber === 6) return "التوزيعة 6 من 6 (الأخيرة)";
    return `التوزيعة ${dealNumber} من 6`;
  }
  switch (dealNumber) {
    case 1:
      return "التوزيعة الأولى";
    case 2:
      return "التوزيعة الثانية";
    case 3:
      return "التوزيعة الثالثة (الأخيرة)";
    default:
      return `التوزيعة ${dealNumber}`;
  }
}
