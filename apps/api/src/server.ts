/**
 * Process bootstrap: load configuration, connect to Postgres, start the server.
 * Excluded from coverage — it is the deployment entry point (Render).
 */

import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPool } from "./db/index.js";

const config = loadConfig();
if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required to start the server");
}

const db = createPool(config.databaseUrl);
const app = createApp(config, { db });

app.listen(config.port, () => {
  console.log(JSON.stringify({ event: "server_started", port: config.port }));
});
