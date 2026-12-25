import { Router } from "express";
import { body } from "express-validator";
import {
  createBloodRequest,
  deleteBloodRequest,
  getBloodRequestById,
  getMatchingRequestsForDonor,
  getMyBloodRequests,
  listBloodRequests,
  updateBloodRequestDetails,
  updateBloodRequestStatus
} from "../controllers/requestController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
import { BLOOD_GROUPS } from "../utils/bloodCompatibility.js";
import { PRIORITY_LEVELS, REQUEST_STATUSES } from "../models/BloodRequest.js";
const router = Router();
router.get("/", optionalAuth, listBloodRequests);
router.get("/my-requests", requireAuth, getMyBloodRequests);
router.get("/matching-for-me", requireAuth, getMatchingRequestsForDonor);
router.post(
  "/",
  requireAuth,
  [
    body("patientIdentifier").trim().isLength({ min: 2, max: 120 }).withMessage("Patient name or hospital case identifier is required."),
    body("requiredBloodGroup").isIn([...BLOOD_GROUPS]).withMessage("Select a valid required blood group."),
    body("unitsRequired").isInt({ min: 1, max: 20 }).withMessage("Units required must be between 1 and 20."),
    body("hospitalName").trim().isLength({ min: 2, max: 160 }).withMessage("Hospital name is required."),
    body("hospitalCity").trim().notEmpty().withMessage("Hospital city is required."),
    body("hospitalAddress").trim().isLength({ min: 4, max: 240 }).withMessage("Hospital address is required."),
    body("pinCode").trim().isLength({ min: 4, max: 16 }).withMessage("PIN / postal code is required."),
    body("requiredDate").isISO8601().withMessage("Required date is invalid."),
    body("priority").isIn([...PRIORITY_LEVELS]).withMessage("Select Critical, Urgent, or Standard priority."),
    body("contactPersonName").trim().isLength({ min: 2, max: 120 }).withMessage("Contact person name is required."),
    body("contactPhone").trim().isLength({ min: 7, max: 30 }).withMessage("Contact phone number is required.")
  ],
  handleValidationErrors,
  createBloodRequest
);
router.get("/:id", optionalAuth, getBloodRequestById);
router.put(
  "/:id",
  requireAuth,
  [
    body("unitsRequired").optional().isInt({ min: 1, max: 20 }),
    body("priority").optional().isIn([...PRIORITY_LEVELS]),
    body("requiredDate").optional().isISO8601()
  ],
  handleValidationErrors,
  updateBloodRequestDetails
);
router.patch(
  "/:id/status",
  requireAuth,
  [
    body("status").isIn([...REQUEST_STATUSES]).withMessage("Invalid blood request status.")
  ],
  handleValidationErrors,
  updateBloodRequestStatus
);
router.delete("/:id", requireAuth, deleteBloodRequest);
var stdin_default = router;
export {
  stdin_default as default
};
