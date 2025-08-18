import express from "express";
import { subscribe, unsubscribe, notify } from "../controllers/subscriptionController.js";

const router = express.Router();

router.post("/subscribe", subscribe);
router.post("/unsubscribe", unsubscribe);
router.post("/notify", notify); // opcional

export default router;
