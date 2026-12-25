import path from "node:path";
import { startBloodConnectServer } from "./server/server.js";
import { env } from "./server/config/env.js";
startBloodConnectServer({
  port: env.port,
  mountFrontend: true,
  projectRoot: path.resolve(process.cwd())
}).catch((err) => {
  console.error("[BloodConnect] Fatal startup error:", err);
  process.exit(1);
});
