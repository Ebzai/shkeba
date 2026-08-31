import { z } from "zod";

/**
 * Curated whitelist of authentic Libyan Shkeba expressions and friendly emojis.
 */
export const LIBYAN_EMOTES_WHITELIST = [
  "شكبة يا ولد! 🔥",
  "طاحت في يدي! 🃏",
  "حيّا بالشريك! 🤝",
  "مبروك الفوز! 🏆",
  "هات اللي عندك! 😏",
  "يا ساتر! 😱",
  "بربيلة حية! ✨",
  "السبعة الحية! 💎",
  "صحيت يا شريك! 👏",
  "حظ أوفر الجولة الجاية! ⏳",
  "العب بسرعة! ⏱️",
  "وين الكارطة؟ 🧐",
  "🔥",
  "👏",
  "🃏",
  "😂",
  "😎",
  "💪",
  "🤔",
  "🎉",
] as const;

export type AllowedEmote = (typeof LIBYAN_EMOTES_WHITELIST)[number];

export function isAllowedEmote(emote: string): boolean {
  return LIBYAN_EMOTES_WHITELIST.includes(emote as AllowedEmote);
}

export const SendEmotePayloadSchema = z.object({
  emote: z
    .string()
    .trim()
    .min(1, "Emote cannot be empty")
    .max(40, "Emote max length is 40 characters")
    .refine((val) => isAllowedEmote(val), {
      message: "Emote must be chosen from the approved Libyan expressions list",
    }),
});

export type SendEmotePayload = z.infer<typeof SendEmotePayloadSchema>;

export const EmoteReceivedDTOSchema = z.object({
  playerId: z.string(),
  seat: z.number().int().min(0).max(3),
  username: z.string(),
  emote: z.string(),
  timestamp: z.string(),
});

export type EmoteReceivedDTO = z.infer<typeof EmoteReceivedDTOSchema>;
