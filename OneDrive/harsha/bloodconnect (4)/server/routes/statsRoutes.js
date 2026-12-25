import { Router } from "express";
import { getPublicPlatformStats } from "../controllers/statsController.js";
const router = Router();
router.get("/", getPublicPlatformStats);
var stdin_default = router;
export {
  stdin_default as default
};
