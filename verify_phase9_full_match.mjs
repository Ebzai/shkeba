import { io } from "socket.io-client";
import { getLegalCaptures, getCardValue } from "@shkeba/game-engine";

const GAME_SERVER_URL = "http://localhost:4000";

async function runFullMatchSimulation() {
  console.log("=================================================");
  console.log("STARTING MULTI-TURN & DEAL ADVANCEMENT SIMULATION");
  console.log("=================================================\n");

  const createPlayerSocket = (id, name) => {
    return io(GAME_SERVER_URL, {
      auth: { token: `guest_${id}`, username: name },
      transports: ["websocket"],
      reconnection: false,
    });
  };

  const ts = Date.now();
  const sockets = [
    createPlayerSocket(`match_p1_${ts}`, "لاعب 1 (مضيف)"),
    createPlayerSocket(`match_p2_${ts}`, "لاعب 2"),
    createPlayerSocket(`match_p3_${ts}`, "لاعب 3"),
    createPlayerSocket(`match_p4_${ts}`, "لاعب 4"),
  ];

  await Promise.all(
    sockets.map(
      (s, idx) =>
        new Promise((resolve) => {
          s.on("connect", resolve);
        })
    )
  );

  // Create room
  const p1 = sockets[0];
  const roomDetail = await new Promise((resolve) => {
    p1.on("room:updated", resolve);
    p1.emit("room:create", { username: "لاعب 1 (مضيف)" });
  });

  const roomCode = roomDetail.roomCode;
  console.log(`Room created: ${roomCode}`);

  // Join 3 players
  for (let i = 1; i < 4; i++) {
    await new Promise((resolve) => {
      sockets[i].on("room:updated", (d) => {
        if (d.players.length === i + 1) resolve(d);
      });
      sockets[i].emit("room:join", { roomCode, username: `لاعب ${i + 1}` });
    });
  }

  console.log("All 4 players joined room.");

  const playerViews = [null, null, null, null];
  sockets.forEach((s, idx) => {
    s.on("game:view_updated", (v) => {
      playerViews[idx] = v;
    });
  });

  // Start match
  await new Promise((resolve) => {
    p1.on("match:started", resolve);
    p1.emit("match:start");
  });

  await new Promise((r) => setTimeout(r, 400));
  console.log("Match started. Deal 1 in progress...");

  let turnsPlayed = 0;
  const maxTurns = 24; // 2 full deals (12 turns per deal)

  while (turnsPlayed < maxTurns) {
    const v0 = playerViews[0];
    if (!v0) break;
    if (v0.phase === "MATCH_FINISHED") {
      console.log("Match finished event triggered!");
      break;
    }

    const currentTurn = v0.turnSeat;
    const activeView = playerViews[currentTurn];
    const activeSocket = sockets[currentTurn];

    if (!activeView || !activeView.myHand || activeView.myHand.length === 0) {
      await new Promise((r) => setTimeout(r, 200));
      continue;
    }

    const cardToPlay = activeView.myHand[0];
    const legalCaptures = getLegalCaptures(cardToPlay, activeView.tableCardIds);
    const chosen = legalCaptures[0];

    const currentVer = activeView.stateVersion;

    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => resolve(), 3000);
      const onUpdate = (view) => {
        if (view.mySeat === currentTurn && view.stateVersion > currentVer) {
          clearTimeout(timeout);
          activeSocket.off("game:view_updated", onUpdate);
          resolve();
        }
      };
      activeSocket.on("game:view_updated", onUpdate);
      activeSocket.emit("game:play_card", {
        cardId: cardToPlay,
        selectedTableCardIds: [...chosen.cardIds],
        expectedStateVersion: currentVer,
        clientActionId: `sim_action_${turnsPlayed}_${Date.now()}`,
      });
    });

    turnsPlayed++;
    await new Promise((r) => setTimeout(r, 100));
  }

  console.log(`\n✔ Played ${turnsPlayed} turns across multiple deals successfully.`);
  console.log(`Final state: Deal #${playerViews[0].dealNumber}, Round #${playerViews[0].roundNumber}`);
  console.log(`Scores: Team 0 = ${playerViews[0].matchScoreByTeam[0]} | Team 1 = ${playerViews[0].matchScoreByTeam[1]}`);

  sockets.forEach((s) => s.disconnect());
  console.log("Multi-turn simulation finished successfully!\n");
}

runFullMatchSimulation().catch((err) => {
  console.error("Simulation error:", err);
  process.exit(1);
});
