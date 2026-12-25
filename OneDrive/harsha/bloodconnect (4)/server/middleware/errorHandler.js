import { validationResult } from "express-validator";
class HttpError extends Error {
  statusCode;
  details;
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      message: errors.array()[0]?.msg || "Validation failed. Please check the form fields.",
      errors: errors.array().map((e) => ({
        field: "path" in e ? e.path : "field",
        message: e.msg
      }))
    });
    return;
  }
  next();
}
function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...err.details ? { details: err.details } : {}
    });
    return;
  }
  const maybeMongo = err;
  if (maybeMongo?.code === 11e3) {
    const field = Object.keys(maybeMongo.keyValue || {})[0] || "record";
    res.status(409).json({
      message: `A record with this ${field} already exists.`
    });
    return;
  }
  if (maybeMongo?.name === "ValidationError" || maybeMongo?.name === "CastError") {
    res.status(400).json({
      message: maybeMongo.message || "Invalid input provided."
    });
    return;
  }
  console.error("[BloodConnect Error]", err);
  res.status(500).json({
    message: "An unexpected server error occurred. Please try again."
  });
}
export {
  HttpError,
  errorHandler,
  handleValidationErrors
};
