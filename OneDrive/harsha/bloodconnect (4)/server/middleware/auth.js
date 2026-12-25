import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
const AUTH_COOKIE_NAME = "bc_token";
function signAuthToken(user) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    email: user.email
  };
  const options = {
    expiresIn: env.jwtExpiresIn
  };
  return jwt.sign(payload, env.jwtSecret, options);
}
function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
function setAuthCookie(res, token) {
  const isHttps = env.appUrl.startsWith("https://") || env.nodeEnv === "production";
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "Max-Age=604800",
    isHttps ? "SameSite=None" : "SameSite=Lax"
  ];
  if (isHttps) {
    parts.push("Secure", "Partitioned");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function clearAuthCookie(res) {
  const isHttps = env.appUrl.startsWith("https://") || env.nodeEnv === "production";
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0",
    isHttps ? "SameSite=None" : "SameSite=Lax"
  ];
  if (isHttps) {
    parts.push("Secure", "Partitioned");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: "bearer" };
  }
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim()) {
    return { token: cookieToken.trim(), source: "cookie" };
  }
  return { token: null, source: null };
}
function verifyCookieCsrf(req) {
  const method = req.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return true;
  if (req.headers["x-requested-with"] === "XMLHttpRequest") return true;
  const origin = req.headers.origin;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}
async function requireAuth(req, res, next) {
  try {
    const { token, source } = extractToken(req);
    if (!token || !source) {
      res.status(401).json({ message: "Authentication required. Please sign in." });
      return;
    }
    if (source === "cookie" && !verifyCookieCsrf(req)) {
      res.status(403).json({ message: "Invalid request origin for cookie-authenticated action." });
      return;
    }
    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.sub);
    if (!user) {
      res.status(401).json({ message: "Account no longer exists. Please sign in again." });
      return;
    }
    if (user.status === "suspended") {
      res.status(403).json({
        message: "This account has been suspended by a platform administrator."
      });
      return;
    }
    req.user = user;
    req.authSource = source;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired session token. Please sign in again." });
  }
}
async function optionalAuth(req, _res, next) {
  try {
    const { token, source } = extractToken(req);
    if (token && source) {
      const decoded = verifyAuthToken(token);
      const user = await User.findById(decoded.sub);
      if (user && user.status === "active") {
        req.user = user;
        req.authSource = source;
      }
    }
  } catch {
  }
  next();
}
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: `Access restricted to ${allowedRoles.join(" or ")} accounts.`
      });
      return;
    }
    next();
  };
}
export {
  AUTH_COOKIE_NAME,
  clearAuthCookie,
  optionalAuth,
  requireAuth,
  requireRole,
  setAuthCookie,
  signAuthToken,
  verifyAuthToken
};
