import { describe, it, expect } from "vitest";
import {
  verifySupabaseToken,
  generateSignedTestToken,
} from "../auth/jwt.js";

describe("Supabase Auth & Identity Boundaries", () => {
  it("authenticates valid Supabase JWT and extracts authoritative userId and username", async () => {
    const validToken = await generateSignedTestToken({
      userId: "11111111-2222-3333-4444-555555555555",
      username: "Ahmed_Shkeba",
      email: "ahmed@example.com",
    });

    const user = await verifySupabaseToken(validToken);

    expect(user.userId).toBe("11111111-2222-3333-4444-555555555555");
    expect(user.username).toBe("Ahmed_Shkeba");
    expect(user.email).toBe("ahmed@example.com");
    expect(user.role).toBe("authenticated");
  });

  it("rejects unsigned or tampered JWT token", async () => {
    const validToken = await generateSignedTestToken({
      userId: "test-user-tamper",
      username: "TamperUser",
    });

    const tamperedToken = validToken.slice(0, -5) + "abcde";
    await expect(verifySupabaseToken(tamperedToken)).rejects.toThrow();
  });

  it("rejects expired JWT token", async () => {
    const expiredToken = await generateSignedTestToken({
      userId: "test-expired",
      username: "ExpiredUser",
      expiresInSeconds: -10, // already expired 10 seconds ago
    });

    await expect(verifySupabaseToken(expiredToken)).rejects.toThrow("JWT verification failed");
  });

  it("rejects empty token string or non-string input", async () => {
    await expect(verifySupabaseToken("")).rejects.toThrow("Token must be a non-empty string");
    await expect(verifySupabaseToken(null as any)).rejects.toThrow("Token must be a non-empty string");
  });

  it("authenticates valid guest identity and enforces guest namespace", async () => {
    const user = await verifySupabaseToken("guest_player123_abc");
    expect(user.userId).toBe("guest_player123_abc");
    expect(user.role).toBe("anon");
    expect(user.username).toBe("Guest_player");
  });

  it("rejects malformed or unsafe guest tokens", async () => {
    await expect(verifySupabaseToken("guest_")).rejects.toThrow("Invalid guest identity token format");
    await expect(verifySupabaseToken("guest_a")).rejects.toThrow("Invalid guest identity token format"); // too short (< 3)
    await expect(verifySupabaseToken("guest_bad$#@*")).rejects.toThrow("Invalid guest identity token format"); // invalid characters
  });

  it("rejects forged unsigned JWT tokens (none algorithm or arbitrary header)", async () => {
    // Unsigned base64 header + payload + no signature
    const forgedToken = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhdHRhY2tlci0xMjMiLCJhdWQiOiJhdXRoZW50aWNhdGVkIn0.";
    await expect(verifySupabaseToken(forgedToken)).rejects.toThrow("JWT verification failed");
  });

  it("authenticates valid Google OAuth JWT and extracts full_name or name as username", async () => {
    const secretKey = new TextEncoder().encode("shkeba-dev-secret-at-least-32-characters-long-key!");
    const jose = await import("jose");
    const googleJwt = await new jose.SignJWT({
      sub: "88888888-4444-4444-4444-888888888888",
      email: "googleuser@gmail.com",
      user_metadata: {
        full_name: "عبدالهادي الليبي",
        avatar_url: "https://lh3.googleusercontent.com/a/sample-avatar",
      },
      role: "authenticated",
      aud: "authenticated",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(secretKey);

    const user = await verifySupabaseToken(googleJwt);
    expect(user.userId).toBe("88888888-4444-4444-4444-888888888888");
    expect(user.username).toBe("عبدالهادي الليبي");
    expect(user.email).toBe("googleuser@gmail.com");
    expect(user.role).toBe("authenticated");
  });
});
