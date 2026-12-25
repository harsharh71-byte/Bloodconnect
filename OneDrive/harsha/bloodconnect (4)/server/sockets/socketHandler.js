import { Server as SocketIOServer } from "socket.io";
import { verifyAuthToken, AUTH_COOKIE_NAME } from "../middleware/auth.js";
import { env } from "../config/env.js";
let ioInstance = null;
function parseCookieHeader(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}
function initSocketServer(httpServer) {
  const allowedOrigins = /* @__PURE__ */ new Set([
    env.appUrl,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
  ]);
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith(".run.app")) {
          callback(null, true);
        } else {
          callback(new Error("Origin not allowed by Socket.IO CORS policy"));
        }
      },
      credentials: true
    }
  });
  ioInstance.use((socket, next) => {
    try {
      const handshakeToken = socket.handshake.auth?.token || parseCookieHeader(socket.handshake.headers.cookie)[AUTH_COOKIE_NAME];
      if (!handshakeToken) {
        return next(new Error("Authentication required for real-time connection"));
      }
      const decoded = verifyAuthToken(handshakeToken);
      socket.data.userId = decoded.sub;
      socket.data.role = decoded.role;
      next();
    } catch {
      next(new Error("Invalid session token"));
    }
  });
  ioInstance.on("connection", (socket) => {
    const userId = socket.data.userId;
    const role = socket.data.role;
    if (userId) {
      socket.join(`user:${userId}`);
    }
    if (role === "admin") {
      socket.join("role:admin");
    }
    socket.emit("socket:ready", {
      connected: true,
      userId,
      role
    });
  });
  return ioInstance;
}
function getIO() {
  return ioInstance;
}
function emitToUser(userId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}
function emitToAdmins(event, payload) {
  if (!ioInstance) return;
  ioInstance.to("role:admin").emit(event, payload);
}
export {
  emitToAdmins,
  emitToUser,
  getIO,
  initSocketServer
};
