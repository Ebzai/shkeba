import { createGameServer } from "./server.js";
import { PROTOCOL_VERSION } from "@shkeba/protocol";
import { ENGINE_RULES_VERSION } from "@shkeba/game-engine";

const PORT = Number(process.env.PORT) || 4000;

const server = createGameServer(PORT);

server.httpServer.listen(PORT, () => {
  console.log(`[Shkeba Game Server] Listening on http://localhost:${PORT}`);
  console.log(
    `[Shkeba Game Server] Engine Rules: v${ENGINE_RULES_VERSION} | Protocol: v${PROTOCOL_VERSION}`
  );
});

export default server;
