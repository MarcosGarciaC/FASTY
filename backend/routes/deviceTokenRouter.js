// routes/subscriptionRoute.js
import express from "express";
import { registerToken, unregisterToken, sendNotification } from "../controllers/deviceTokenModelController.js";

const router = express.Router();

router.post("/register", registerToken);
router.post("/unregister", unregisterToken);
router.post("/send-notification", sendNotification);


export default router;
