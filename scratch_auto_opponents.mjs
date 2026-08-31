import { io } from "socket.io-client";
import { getLegalCaptures } from "@shkeba/game-engine";

const GAME_SERVER_URL = "http://localhost:4000";
const roomCode = process.argv[2] ? process.argv[2].toUpperCase() : null;

if (!roomCode) {
  console.error("Usage: node scratch_auto_opponents.mjs <ROOM_CODE>");
  process.exit(1);
}

console.log(`Connecting 3 opponent/partner bots to room [${roomCode}]...`);

const bots = [
  { id: `bot_p2_${Date.now()}`, name: "سالم (الخصم 1)", seat: 1 },
  { id: `bot_p3_${Date.now()}`, name: "عمر (الشريك)", seat: 2 },
  { id: `bot_p4_${Date.now()}`, name: "يوسف (الخصم 2)", seat: 3 },
];

const sockets = [];

for (const b of bots) {
  const socket = io(GAME_SERVER_URL, {
    auth: {
      token: `guest_${b.id}`,
      username: b.name,
    },
    transports: ["websocket", "polling"],
  });

  socket.on("connect", () => {
    console.log(`[${b.name}] Connected to server, joining room ${roomCode}...`);
    socket.emit("room:join", { roomCode, username: b.name });
  });

  socket.on("room:updated", (detail) => {
    console.log(`[${b.name}] Room updated: ${detail.players.length}/4 players`);
  });

  socket.on("game:view_updated", async (view) => {
    if (view.isMyTurn && view.phase === "PLAYING_TRICKS") {
      console.log(`[${b.name}] It is my turn! (Seat ${view.mySeat}) Hand size: ${view.myHand.length}`);
      // Wait 1 second to simulate natural thinking
      await new Promise((r) => setTimeout(r, 1200));

      if (!view.myHand || view.myHand.length === 0) return;
      const cardToPlay = view.myHand[0];
      const captureOptions = getLegalCaptures(cardToPlay, view.tableCardIds);
      const chosenOption = captureOptions[0];
      const selectedTableCards = [...chosenOption.cardIds];

      console.log(`[${b.name}] Playing ${cardToPlay} (${chosenOption.type}) with table cards: [${selectedTableCards.join(", ")}]`);

      socket.emit("game:play_card", {
        cardId: cardToPlay,
        selectedTableCardIds: selectedTableCards,
        expectedStateVersion: view.stateVersion,
        clientActionId: `bot_act_${Date.now()}`,
      });

      // Send a random Libyan emote occasionally
      if (Math.random() > 0.6) {
        setTimeout(() => {
          socket.emit("chat:send_emote", { emote: "حيّا بالشريك! 🤝" });
        }, 1500);
      }
    }
  });

  socket.on("chat:emote_received", (dto) => {
    console.log(`[CHAT] ${dto.username} (Seat ${dto.seat}): ${dto.emote}`);
  });

  socket.on("game:error", (err) => {
    console.error(`[${b.name}] Error:`, err);
  });

  sockets.push(socket);
}

console.log("Bots initialized and waiting...");
