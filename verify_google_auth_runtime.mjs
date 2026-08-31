import { io } from "socket.io-client";
import * as jose from "jose";
import http from "node:http";

const GAME_SERVER_URL = "http://localhost:4000";
const WEB_APP_URL = "http://localhost:3000";
const DEFAULT_JWT_SECRET = "shkeba-dev-secret-at-least-32-characters-long-key!";

function checkHttp(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ statusCode: res.statusCode, body: data }));
    }).on("error", (err) => reject(err));
  });
}

async function createGoogleJwt(userId, email, fullName, avatarUrl) {
  const secretKey = new TextEncoder().encode(DEFAULT_JWT_SECRET);
  return new jose.SignJWT({
    sub: userId,
    email: email,
    user_metadata: {
      full_name: fullName,
      avatar_url: avatarUrl,
    },
    role: "authenticated",
    aud: "authenticated",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(secretKey);
}

async function runVerification() {
  console.log("=================================================");
  console.log("GOOGLE OAUTH & SHKEBA RUNTIME INTEGRATION TEST");
  console.log("=================================================\n");

  // 1. Health check
  console.log("▶ [1/6] Checking Web App & Game Server...");
  const serverRes = await checkHttp(`${GAME_SERVER_URL}/`);
  const webRes = await checkHttp(`${WEB_APP_URL}/login`);
  console.log(`  ✔ Game Server HTTP Status: ${serverRes.statusCode}`);
  console.log(`  ✔ Web App /login HTTP Status: ${webRes.statusCode}`);

  if (!webRes.body.includes("المتابعة باستخدام Google")) {
    throw new Error("Google login button text missing in /login HTML response!");
  }
  console.log("  ✔ Verified Google Login Button is present in /login HTML");

  if (!webRes.body.includes("أو عبر الطرق التالية")) {
    throw new Error("Divider text missing in /login HTML response!");
  }
  console.log("  ✔ Verified Arabic divider is present in /login HTML");

  // 2. Google Authenticated Socket Handshake
  console.log("\n▶ [2/6] Authenticating Google User on Game Server via Socket.IO...");
  const googleUserId = `a${Date.now().toString(16).slice(-7)}-1234-4567-890a-bcdef1234567`;
  const googleEmail = "tariq.tripoli@gmail.com";
  const googleName = "طارق طرابلس";
  const googleAvatar = "https://lh3.googleusercontent.com/a/sample-avatar";
  const googleToken = await createGoogleJwt(googleUserId, googleEmail, googleName, googleAvatar);

  const googleSocket = io(GAME_SERVER_URL, {
    auth: {
      token: googleToken,
      username: googleName,
    },
    transports: ["websocket", "polling"],
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Google Socket timeout")), 5000);
    googleSocket.on("connect", () => {
      clearTimeout(timeout);
      resolve();
    });
    googleSocket.on("connect_error", (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
  console.log(`  ✔ Google player [${googleName}] authenticated via Supabase JWT with ID: ${googleUserId}`);

  // 3. Room Creation by Google Authenticated User
  console.log("\n▶ [3/6] Google Player Creating Room...");
  let roomCode = null;
  const roomCreatePromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Room creation timeout")), 5000);
    googleSocket.on("room:updated", (detail) => {
      clearTimeout(timeout);
      resolve(detail);
    });
    googleSocket.on("game:error", (err) => {
      clearTimeout(timeout);
      reject(new Error(`Server error: ${err.message}`));
    });
  });

  googleSocket.emit("room:create", { username: googleName });
  const roomDetail = await roomCreatePromise;
  roomCode = roomDetail.roomCode;
  console.log(`  ✔ Room [${roomCode}] created successfully by Google User`);
  console.log(`  ✔ Host Seat: 0, Player Name: ${roomDetail.players[0].username}, IsHost: ${roomDetail.players[0].isHost}`);

  // 4. Guest Players Joining Google User's Room
  console.log("\n▶ [4/6] Connecting 3 Guest Players to Google User Room...");
  const createGuest = (guestId, name) => {
    return io(GAME_SERVER_URL, {
      auth: {
        token: `guest_${guestId}`,
        username: name,
      },
      transports: ["websocket", "polling"],
    });
  };

  const g2 = createGuest(`g2_${Date.now()}`, "فاطمة_زائر");
  const g3 = createGuest(`g3_${Date.now()}`, "علي_زائر");
  const g4 = createGuest(`g4_${Date.now()}`, "مريم_زائر");

  const joinGuest = (sock, name) => {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`${name} join timeout`)), 5000);
      const handler = (detail) => {
        const p = detail.players.find((item) => item.username === name);
        if (p) {
          clearTimeout(timeout);
          sock.off("room:updated", handler);
          resolve(detail);
        }
      };
      sock.on("room:updated", handler);
      sock.on("game:error", (err) => {
        clearTimeout(timeout);
        reject(new Error(err.message));
      });
      sock.emit("room:join", { roomCode, username: name });
    });
  };

  await joinGuest(g2, "فاطمة_زائر");
  await joinGuest(g3, "علي_زائر");
  const finalRoom = await joinGuest(g4, "مريم_زائر");
  console.log(`  ✔ 4 Players in Room: ${finalRoom.players.map(p => p.username).join(", ")}`);

  // 5. Match Start & Multiplayer Gameplay
  console.log("\n▶ [5/6] Starting Match with Google Player & 3 Guests...");
  const matchStartPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Match start timeout")), 5000);
    googleSocket.on("match:started", () => {
      clearTimeout(timeout);
      resolve();
    });
    googleSocket.on("game:error", (err) => {
      clearTimeout(timeout);
      reject(new Error(err.message));
    });
  });

  googleSocket.emit("match:start");
  await matchStartPromise;
  console.log("  ✔ Match started successfully! All 4 players in match.");

  // Receive game view
  const gameViewPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Game view timeout")), 5000);
    googleSocket.on("game:view_updated", (view) => {
      clearTimeout(timeout);
      resolve(view);
    });
  });

  const view = await gameViewPromise;
  console.log(`  ✔ Google player received private hand (${view.myHand.length} cards) and table cards (${view.tableCardIds.length} cards)`);

  // 6. Disconnect & Teardown
  console.log("\n▶ [6/6] Cleaning up sockets...");
  googleSocket.disconnect();
  g2.disconnect();
  g3.disconnect();
  g4.disconnect();
  console.log("  ✔ All test sockets disconnected cleanly.");

  console.log("\n=================================================");
  console.log("ALL RUNTIME VERIFICATION CHECKS PASSED (6/6)");
  console.log("=================================================");
}

runVerification().catch((err) => {
  console.error("❌ Runtime Verification Failed:", err);
  process.exit(1);
});
