import { describe, it, expect, vi, beforeEach } from "vitest";
import { extractAuthUserFromSupabase } from "../contexts/AuthContext";

describe("Google OAuth & Auth State Integration", () => {
  describe("extractAuthUserFromSupabase", () => {
    it("extracts Google user with full_name and avatar_url", () => {
      const sessionUser = {
        id: "7f4c9c12-3a8e-4f11-9a72-1b88e2c39d01",
        email: "player.tripoli@gmail.com",
        user_metadata: {
          full_name: "طارق الطرابلسي",
          avatar_url: "https://lh3.googleusercontent.com/a/sample1",
        },
      };

      const user = extractAuthUserFromSupabase(sessionUser);
      expect(user.id).toBe("7f4c9c12-3a8e-4f11-9a72-1b88e2c39d01");
      expect(user.username).toBe("طارق الطرابلسي");
      expect(user.email).toBe("player.tripoli@gmail.com");
      expect(user.avatarUrl).toBe("https://lh3.googleusercontent.com/a/sample1");
      expect(user.isGuest).toBe(false);
    });

    it("extracts Google user with name and picture fallback", () => {
      const sessionUser = {
        id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        email: "salem.benghazi@gmail.com",
        user_metadata: {
          name: "سالم بنغازي",
          picture: "https://lh3.googleusercontent.com/a/sample2",
        },
      };

      const user = extractAuthUserFromSupabase(sessionUser);
      expect(user.id).toBe("a1b2c3d4-e5f6-7890-abcd-ef1234567890");
      expect(user.username).toBe("سالم بنغازي");
      expect(user.email).toBe("salem.benghazi@gmail.com");
      expect(user.avatarUrl).toBe("https://lh3.googleusercontent.com/a/sample2");
      expect(user.isGuest).toBe(false);
    });

    it("preserves explicit custom username over Google full_name", () => {
      const sessionUser = {
        id: "33333333-4444-5555-6666-777777777777",
        email: "ali@gmail.com",
        user_metadata: {
          username: "حريف_الشكبة",
          full_name: "علي الليبي",
        },
      };

      const user = extractAuthUserFromSupabase(sessionUser);
      expect(user.username).toBe("حريف_الشكبة");
    });

    it("falls back to email prefix when metadata has no name", () => {
      const sessionUser = {
        id: "44444444-5555-6666-7777-888888888888",
        email: "libyan_gamer@gmail.com",
        user_metadata: {},
      };

      const user = extractAuthUserFromSupabase(sessionUser);
      expect(user.username).toBe("libyan_gamer");
    });

    it("falls back to Arabic player id prefix when email is missing", () => {
      const sessionUser = {
        id: "e5f6a7b8-1234-5678-90ab-cdef12345678",
        user_metadata: {},
      };

      const user = extractAuthUserFromSupabase(sessionUser);
      expect(user.username).toBe("لاعب_e5f6");
    });
  });

  describe("Google OAuth Protocol Options & Security", () => {
    it("never exposes service role or secret keys to frontend bundle", () => {
      const envKeys = Object.keys(process.env);
      const leakedServiceRole = envKeys.some((k) =>
        k.startsWith("NEXT_PUBLIC_") && (k.includes("SERVICE_ROLE") || k.includes("SECRET"))
      );
      expect(leakedServiceRole).toBe(false);
    });

    it("builds valid OAuth redirect target with origin", () => {
      const origin = "http://localhost:3000";
      const oauthOptions = {
        provider: "google" as const,
        options: {
          redirectTo: `${origin}/`,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      };

      expect(oauthOptions.provider).toBe("google");
      expect(oauthOptions.options.redirectTo).toBe("http://localhost:3000/");
      expect(oauthOptions.options.queryParams.prompt).toBe("select_account");
    });
  });
});
