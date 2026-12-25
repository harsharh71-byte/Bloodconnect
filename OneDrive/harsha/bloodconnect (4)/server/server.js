import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";
import { seedDemoDataIfEmpty } from "./services/seedService.js";
import { initSocketServer } from "./sockets/socketHandler.js";
import { sanitizeRequestMiddleware } from "./middleware/sanitize.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import contactRequestRoutes from "./routes/contactRequestRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
async function startBloodConnectServer(options = {}) {
  await connectDatabase();
  await seedDemoDataIfEmpty();
  const app = express();
  app.set("trust proxy", 1);
  const allowedOrigins = /* @__PURE__ */ new Set([
    env.appUrl,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
  ]);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith(".run.app")) {
          callback(null, true);
        } else {
          callback(new Error("Origin not allowed by CORS"));
        }
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());
  app.use(sanitizeRequestMiddleware);
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "BloodConnect API" });
  });
  app.use("/api", apiRateLimiter);
  app.use("/api/stats", statsRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/donors", donorRoutes);
  app.use("/api/requests", requestRoutes);
  app.use("/api/contact-requests", contactRequestRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api", (_req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
  });
  app.use(errorHandler);
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);
  const projectRoot = options.projectRoot || process.cwd();
  const mountFrontend = options.mountFrontend ?? false;
  if (mountFrontend) {
    const isProd = env.nodeEnv === "production";
    const distPath = path.resolve(projectRoot, "dist");
    if (!isProd) {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        configFile: path.resolve(projectRoot, "vite.config.js"),
        server: { middlewareMode: true },
        appType: "spa"
      });
      app.use(vite.middlewares);
    } else if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }
  const listenPort = options.port ?? (mountFrontend ? env.port : Number(process.env.PORT || 5e3));
  httpServer.listen(listenPort, "0.0.0.0", () => {
    console.log(
      `[BloodConnect] Server running on http://0.0.0.0:${listenPort} (${env.nodeEnv})`
    );
  });
  return httpServer;
}
const isDirectExecution = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectExecution) {
  startBloodConnectServer({ mountFrontend: false }).catch((err) => {
    console.error("[BloodConnect] Fatal startup error:", err);
    process.exit(1);
  });
}
export {
  startBloodConnectServer
};
