import { Router } from "express";
import { body } from "express-validator";
import {
  generateAdminReport,
  getAdminDashboard,
  listAdminDonors,
  listAdminRequests,
  listAdminUsers,
  updateUserStatus,
  verifyDonorProfile
} from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
const router = Router();
router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", getAdminDashboard);
router.get("/users", listAdminUsers);
router.get("/donors", listAdminDonors);
router.get("/requests", listAdminRequests);
router.get("/reports", generateAdminReport);
router.patch(
  "/users/:id/status",
  [body("status").isIn(["active", "suspended"]).withMessage("Status must be active or suspended.")],
  handleValidationErrors,
  updateUserStatus
);
router.patch(
  "/donors/:id/verify",
  [body("isVerified").isBoolean().withMessage("isVerified must be true or false.")],
  handleValidationErrors,
  verifyDonorProfile
);
var stdin_default = router;
export {
  stdin_default as default
};
