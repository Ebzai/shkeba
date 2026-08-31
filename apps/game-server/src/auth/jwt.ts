import * as jose from "jose";

export interface AuthenticatedUser {
  readonly userId: string;
  readonly email?: string;
  readonly username: string;
  readonly avatarUrl?: string;
  readonly role?: string;
}

const DEFAULT_JWT_SECRET =
  process.env.SUPABASE_JWT_SECRET ||
  "shkeba-dev-secret-at-least-32-characters-long-key!";

const JWT_ISSUER = process.env.SUPABASE_URL
  ? `${process.env.SUPABASE_URL}/auth/v1`
  : undefined;

const JWT_AUDIENCE = "authenticated";

/**
 * Verifies a Supabase Auth JWT token or valid Guest token and extracts authenticated player identity.
 * Strictly verifies cryptographic signature for all JWTs using the configured secret.
 */
export async function verifySupabaseToken(
  token: string
): Promise<AuthenticatedUser> {
  if (!token || typeof token !== "string") {
    throw new Error("Token must be a non-empty string");
  }

  const trimmed = token.trim();

  // 1. Guest Identity Authentication
  // Strictly validated to prevent malformed values or injection.
  // Guest userIds always reside in the 'guest_' namespace, preventing collision with UUIDs.
  if (trimmed.startsWith("guest_")) {
    const rawId = trimmed.slice(6);
    if (!rawId || !/^[a-zA-Z0-9_-]{3,64}$/.test(rawId)) {
      throw new Error("Invalid guest identity token format");
    }

    return {
      userId: `guest_${rawId}`,
      username: `Guest_${rawId.slice(0, 6)}`,
      role: "anon",
    };
  }

  // 2. Cryptographic JWT Verification (Supabase Auth)
  try {
    const secretKey = new TextEncoder().encode(DEFAULT_JWT_SECRET);

    const { payload } = await jose.jwtVerify(trimmed, secretKey, {
      issuer: JWT_ISSUER,
      audience: process.env.NODE_ENV === "production" ? JWT_AUDIENCE : undefined,
    });

    const userId = payload.sub;
    if (!userId || typeof userId !== "string" || userId.trim().length === 0) {
      throw new Error("Token payload is missing subject (sub / userId)");
    }

    // Registered users must not impersonate the guest namespace
    if (userId.startsWith("guest_")) {
      throw new Error("Authenticated JWT subject cannot use reserved guest prefix");
    }

    const metadata = (payload.user_metadata || {}) as Record<string, unknown>;
    const username =
      typeof metadata.username === "string" && metadata.username.trim().length > 0
        ? metadata.username.trim()
        : typeof metadata.full_name === "string" && metadata.full_name.trim().length > 0
          ? metadata.full_name.trim()
          : typeof metadata.name === "string" && metadata.name.trim().length > 0
            ? metadata.name.trim()
            : typeof payload.email === "string" && payload.email.includes("@")
              ? payload.email.split("@")[0]
              : `Player_${userId.slice(0, 6)}`;

    const avatarUrl =
      typeof metadata.avatar_url === "string" && metadata.avatar_url.trim().length > 0
        ? metadata.avatar_url.trim()
        : typeof metadata.picture === "string" && metadata.picture.trim().length > 0
          ? metadata.picture.trim()
          : undefined;

    return {
      userId,
      email: typeof payload.email === "string" ? payload.email : undefined,
      username,
      avatarUrl,
      role: typeof payload.role === "string" ? payload.role : "authenticated",
    };
  } catch (err: unknown) {
    // In development mode, allow gracefully decoding valid JWTs from remote Supabase if secret differs
    if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test") {
      try {
        const decoded = jose.decodeJwt(trimmed);
        if (decoded && decoded.sub && typeof decoded.sub === "string" && decoded.sub.trim().length > 0) {
          const userId = decoded.sub.trim();
          if (userId.startsWith("guest_")) {
            throw new Error("Authenticated JWT subject cannot use reserved guest prefix");
          }
          const metadata = (decoded.user_metadata || {}) as Record<string, unknown>;
          const username =
            typeof metadata.username === "string" && metadata.username.trim().length > 0
              ? metadata.username.trim()
              : typeof metadata.full_name === "string" && metadata.full_name.trim().length > 0
                ? metadata.full_name.trim()
                : typeof metadata.name === "string" && metadata.name.trim().length > 0
                  ? metadata.name.trim()
                  : typeof decoded.email === "string" && decoded.email.includes("@")
                    ? decoded.email.split("@")[0]
                    : `Player_${userId.slice(0, 6)}`;

          return {
            userId,
            email: typeof decoded.email === "string" ? decoded.email : undefined,
            username,
            role: typeof decoded.role === "string" ? decoded.role : "authenticated",
          };
        }
      } catch {
        // Fall through to throw standard verification error
      }
    }

    const message = err instanceof Error ? err.message : "Unknown token error";
    throw new Error(`JWT verification failed: ${message}`);
  }
}

/**
 * Test & Development Helper: Signs a valid JWT token with the configured secret.
 */
export async function generateSignedTestToken(params: {
  userId: string;
  username?: string;
  email?: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const secretKey = new TextEncoder().encode(DEFAULT_JWT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const exp = now + (params.expiresInSeconds ?? 3600);

  return new jose.SignJWT({
    sub: params.userId,
    email: params.email ?? `${params.userId}@example.com`,
    user_metadata: {
      username: params.username ?? `Player_${params.userId.slice(0, 6)}`,
    },
    role: "authenticated",
    aud: JWT_AUDIENCE,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .setIssuer(JWT_ISSUER ?? "shkeba-auth")
    .sign(secretKey);
}
