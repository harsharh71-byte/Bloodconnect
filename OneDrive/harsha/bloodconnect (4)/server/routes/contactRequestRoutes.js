import { Router } from "express";
import { body } from "express-validator";
import {
  createContactRequest,
  listContactRequests,
  respondToContactRequest
} from "../controllers/contactRequestController.js";
import { requireAuth } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/errorHandler.js";
const router = Router();
router.use(requireAuth);
router.get("/", listContactRequests);
router.post(
  "/",
  [
    body("donorId").trim().notEmpty().withMessage("Donor ID is required."),
    body("message").trim().isLength({ min: 10, max: 600 }).withMessage("Please include a brief coordination message (at least 10 characters).")
  ],
  handleValidationErrors,
  createContactRequest
);
router.patch(
  "/:id/respond",
  [
    body("status").isIn(["Accepted", "Declined"]).withMessage("Response must be Accepted or Declined.")
  ],
  handleValidationErrors,
  respondToContactRequest
);
var stdin_default = router;
export {
  stdin_default as default
};
