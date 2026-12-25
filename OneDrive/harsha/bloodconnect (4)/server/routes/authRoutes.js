import { Router } from "express";
import { body } from "express-validator";
import {
  bootstrapAdmin,
  demoLogin,
  forgotPassword,
  getBootstrapStatus,
  getMe,
  getSession,
  login,
  logout,
  register,
  resetPassword,
  updateAccountProfile
} from "../controllers/authController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
import { authRateLimiter } from "../middleware/rateLimiter.js";
const router = Router();
router.get("/bootstrap-status", getBootstrapStatus);
router.post(
  "/bootstrap-admin",
  authRateLimiter,
  [
    body("fullName").trim().isLength({ min: 2, max: 120 }).withMessage("Full name is required."),
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("phone").trim().isLength({ min: 7, max: 30 }).withMessage("Valid phone number is required."),
    body("password").isLength({ min: 8 }).withMessage("Admin password must be at least 8 characters long."),
    body("city").trim().notEmpty().withMessage("City is required."),
    body("state").trim().notEmpty().withMessage("State is required.")
  ],
  handleValidationErrors,
  bootstrapAdmin
);
router.post(
  "/register",
  authRateLimiter,
  [
    body("fullName").trim().isLength({ min: 2, max: 120 }).withMessage("Full name is required."),
    body("email").isEmail().withMessage("Please provide a valid email address."),
    body("phone").trim().isLength({ min: 7, max: 30 }).withMessage("Please provide a valid phone number."),
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters long."),
    body("confirmPassword").custom((val, { req }) => val === req.body.password).withMessage("Passwords do not match."),
    body("city").trim().notEmpty().withMessage("City is required."),
    body("state").trim().notEmpty().withMessage("State is required."),
    body("role").isIn(["donor", "recipient"]).withMessage("Please choose either Donor or Recipient role.")
  ],
  handleValidationErrors,
  register
);
router.post(
  "/login",
  authRateLimiter,
  [
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("password").notEmpty().withMessage("Password is required.")
  ],
  handleValidationErrors,
  login
);
router.post(
  "/demo-login",
  authRateLimiter,
  [body("role").isIn(["donor", "recipient"]).withMessage("Select donor or recipient demo account.")],
  handleValidationErrors,
  demoLogin
);
router.post("/logout", logout);
router.post(
  "/forgot-password",
  authRateLimiter,
  [body("email").isEmail().withMessage("Please enter a valid email address.")],
  handleValidationErrors,
  forgotPassword
);
router.post(
  "/reset-password",
  authRateLimiter,
  [
    body("token").trim().notEmpty().withMessage("Reset token is required."),
    body("password").isLength({ min: 8 }).withMessage("New password must be at least 8 characters long.")
  ],
  handleValidationErrors,
  resetPassword
);
router.get("/session", optionalAuth, getSession);
router.get("/me", requireAuth, getMe);
router.put(
  "/profile",
  requireAuth,
  [
    body("fullName").optional().trim().isLength({ min: 2, max: 120 }),
    body("phone").optional().trim().isLength({ min: 7, max: 30 }),
    body("city").optional().trim().isLength({ min: 2, max: 80 }),
    body("state").optional().trim().isLength({ min: 2, max: 80 })
  ],
  handleValidationErrors,
  updateAccountProfile
);
var stdin_default = router;
export {
  stdin_default as default
};
