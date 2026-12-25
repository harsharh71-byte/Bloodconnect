import { Router } from "express";
import { body } from "express-validator";
import {
  getDonorById,
  getMyDonorProfile,
  logDonationHistory,
  registerDonor,
  searchDonors,
  updateDonorAvailability,
  updateMyDonorProfile
} from "../controllers/donorController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
const router = Router();
router.get("/", optionalAuth, searchDonors);
router.get("/my-profile", requireAuth, getMyDonorProfile);
router.post(
  "/register",
  requireAuth,
  [
    body("fullName").trim().isLength({ min: 2, max: 120 }).withMessage("Full name is required."),
    body("age").isInt({ min: 18, max: 75 }).withMessage("Donor age must be between 18 and 75 years."),
    body("bloodGroup").isIn([...BLOOD_GROUPS]).withMessage("Please select a valid blood group."),
    body("phone").trim().isLength({ min: 7, max: 30 }).withMessage("Valid phone number is required."),
    body("email").isEmail().withMessage("Valid email address is required."),
    body("city").trim().notEmpty().withMessage("City is required."),
    body("state").trim().notEmpty().withMessage("State is required."),
    body("pinCode").trim().isLength({ min: 4, max: 16 }).withMessage("PIN / postal code is required."),
    body("approximateLocation").trim().isLength({ min: 3, max: 200 }).withMessage("Approximate area or neighborhood is required."),
    body("consentToContact").equals("true").optional().custom((v) => v === true || v === "true")
  ],
  handleValidationErrors,
  registerDonor
);
router.put(
  "/profile",
  requireAuth,
  [
    body("age").optional().isInt({ min: 18, max: 75 }).withMessage("Age must be between 18 and 75."),
    body("bloodGroup").optional().isIn([...BLOOD_GROUPS]).withMessage("Invalid blood group."),
    body("phone").optional().trim().isLength({ min: 7, max: 30 }),
    body("city").optional().trim().notEmpty(),
    body("state").optional().trim().notEmpty(),
    body("pinCode").optional().trim().isLength({ min: 4, max: 16 })
  ],
  handleValidationErrors,
  updateMyDonorProfile
);
router.patch(
  "/availability",
  requireAuth,
  [body("isAvailable").isBoolean().withMessage("Availability must be true or false.")],
  handleValidationErrors,
  updateDonorAvailability
);
router.post(
  "/donations",
  requireAuth,
  [
    body("bloodBankOrHospital").trim().isLength({ min: 2, max: 160 }).withMessage("Hospital or blood bank name is required."),
    body("donationDate").isISO8601().withMessage("Valid donation date is required."),
    body("unitsDonated").optional().isInt({ min: 1, max: 3 })
  ],
  handleValidationErrors,
  logDonationHistory
);
router.get("/:id", optionalAuth, getDonorById);
var stdin_default = router;
export {
  stdin_default as default
};
