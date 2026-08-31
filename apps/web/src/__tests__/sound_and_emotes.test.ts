import { describe, it, expect, beforeEach } from "vitest";
import { soundEngine } from "../lib/audio/sound-engine";
import {
  SendEmotePayloadSchema,
  LIBYAN_EMOTES_WHITELIST,
  isAllowedEmote,
} from "@shkeba/protocol";

describe("Phase 7: Sound Engine & Libyan Emotes", () => {
  beforeEach(() => {
    soundEngine.setMuted(false);
    soundEngine.setHapticsEnabled(true);
  });

  it("toggles sound mute state and persists preference", () => {
    soundEngine.setMuted(true);
    expect(soundEngine.getMuted()).toBe(true);

    soundEngine.setMuted(false);
    expect(soundEngine.getMuted()).toBe(false);
  });

  it("toggles haptics state correctly", () => {
    soundEngine.setHapticsEnabled(false);
    expect(soundEngine.getHapticsEnabled()).toBe(false);

    soundEngine.setHapticsEnabled(true);
    expect(soundEngine.getHapticsEnabled()).toBe(true);
  });

  it("executes sound trigger methods safely without unhandled exceptions", () => {
    expect(() => soundEngine.playCardDealSound()).not.toThrow();
    expect(() => soundEngine.playCardDropSound()).not.toThrow();
    expect(() => soundEngine.playCardCaptureSound()).not.toThrow();
    expect(() => soundEngine.playTurnAlertSound()).not.toThrow();
    expect(() => soundEngine.playShkebaCelebrationSound()).not.toThrow();
    expect(() => soundEngine.playVictorySound()).not.toThrow();
    expect(() => soundEngine.playEmotePopSound()).not.toThrow();
    expect(() => soundEngine.triggerHaptic("light")).not.toThrow();
  });

  it("validates approved Libyan emotes against whitelist schema", () => {
    for (const emote of LIBYAN_EMOTES_WHITELIST) {
      expect(isAllowedEmote(emote)).toBe(true);
      const parseResult = SendEmotePayloadSchema.safeParse({ emote });
      expect(parseResult.success).toBe(true);
    }
  });

  it("rejects unauthorized, arbitrary, or malicious emote payloads", () => {
    const malicious1 = SendEmotePayloadSchema.safeParse({
      emote: "<script>alert('hack')</script>",
    });
    expect(malicious1.success).toBe(false);

    const empty = SendEmotePayloadSchema.safeParse({ emote: "" });
    expect(empty.success).toBe(false);

    const unapproved = SendEmotePayloadSchema.safeParse({
      emote: "عبارة غير موجودة في القائمة المعتمدة",
    });
    expect(unapproved.success).toBe(false);
  });
});
