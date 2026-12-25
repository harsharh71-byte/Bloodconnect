import mongoose from "mongoose";
function cleanValue(val) {
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === "object") {
    const cleaned = {};
    for (const [key, nested] of Object.entries(val)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      cleaned[key] = cleanValue(nested);
    }
    return cleaned;
  }
  return val;
}
function sanitizeRequestMiddleware(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    const sanitizedQuery = cleanValue(req.query);
    for (const key of Object.keys(req.query)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete req.query[key];
      } else if (key in sanitizedQuery) {
        req.query[key] = sanitizedQuery[key];
      }
    }
  }
  next();
}
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export {
  escapeRegex,
  isValidObjectId,
  sanitizeRequestMiddleware
};
