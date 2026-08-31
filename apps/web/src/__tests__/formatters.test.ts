import { describe, it, expect } from "vitest";
import {
  getCardDisplayNameAr,
  getRelativeSeatNameAr,
  getTeamNameAr,
  getDealNameAr,
  SUIT_NAMES_AR,
  RANK_NAMES_AR,
} from "../lib/formatters";
import type { CardId, Seat, Team } from "@shkeba/game-engine";

describe("Web Formatters and Arabic Translations", () => {
  it("formats standard cards correctly in Arabic", () => {
    expect(getCardDisplayNameAr("dinari-1" as CardId)).toBe("آس الديناري");
    expect(getCardDisplayNameAr("spati-king" as CardId)).toBe("شايب / ملك (10) سباتي");
    expect(getCardDisplayNameAr("koba-jack" as CardId)).toBe("غلام / صبي (8) كوبة");
    expect(getCardDisplayNameAr("syoof-queen" as CardId)).toBe("فرس / خيال (9) سيوف");
    expect(getCardDisplayNameAr("dinari-5" as CardId)).toBe("5 ديناري");
  });

  it("formats 7 Dinari (السبعة الحية) with special aura title", () => {
    const sevenDinariName = getCardDisplayNameAr("dinari-7" as CardId);
    expect(sevenDinariName).toContain("السبعة الحية");
  });

  it("correctly calculates relative player positions from local player seat", () => {
    const mySeat: Seat = 0;
    expect(getRelativeSeatNameAr(0, mySeat)).toBe("أنت");
    expect(getRelativeSeatNameAr(1, mySeat)).toContain("الخصم الأيمن");
    expect(getRelativeSeatNameAr(2, mySeat)).toContain("الشريك");
    expect(getRelativeSeatNameAr(3, mySeat)).toContain("الخصم الأيسر");

    // From seat 2 perspective
    const mySeat2: Seat = 2;
    expect(getRelativeSeatNameAr(2, mySeat2)).toBe("أنت");
    expect(getRelativeSeatNameAr(0, mySeat2)).toContain("الشريك");
  });

  it("formats team names and deal labels accurately in Libyan Arabic", () => {
    expect(getTeamNameAr(0 as Team)).toContain("الفريق الأول");
    expect(getTeamNameAr(1 as Team)).toContain("الفريق الثاني");

    expect(getDealNameAr(1, 3)).toContain("التوزيعة الأولى");
    expect(getDealNameAr(2, 3)).toContain("التوزيعة الثانية");
    expect(getDealNameAr(3, 3)).toContain("التوزيعة الثالثة");

    // 1v1 6 deals
    expect(getDealNameAr(1, 6)).toContain("التوزيعة 1 من 6");
    expect(getDealNameAr(6, 6)).toContain("التوزيعة 6 من 6");

    // 1v1 relative seat
    expect(getRelativeSeatNameAr(1, 0, "1v1")).toBe("الخصم");
    expect(getRelativeSeatNameAr(0, 0, "1v1")).toBe("أنت");
  });

  it("contains complete suit and rank dictionaries", () => {
    expect(SUIT_NAMES_AR.dinari).toBe("ديناري");
    expect(SUIT_NAMES_AR.spati).toBe("سباتي");
    expect(SUIT_NAMES_AR.koba).toBe("كوبة");
    expect(SUIT_NAMES_AR.syoof).toBe("سيوف");

    expect(RANK_NAMES_AR["7"]).toBe("7");
    expect(RANK_NAMES_AR.king).toContain("شايب");
  });
});
