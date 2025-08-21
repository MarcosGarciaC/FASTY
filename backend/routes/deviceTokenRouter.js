// routes/subscriptionRoute.js
import express from "express";
import { registerToken, unregisterToken } from "../controllers/deviceTokenModelController.js";

const router = express.Router();

router.post("/register", registerToken);
router.post("/unregister", unregisterToken);

export default router;
