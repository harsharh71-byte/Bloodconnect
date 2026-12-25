import rateLimit from "express-rate-limit";
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Please wait a few minutes and try again."
  }
});
const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1e3,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests from this client. Please slow down and try again shortly."
  }
});
export {
  apiRateLimiter,
  authRateLimiter
};
