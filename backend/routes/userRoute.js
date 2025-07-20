import express from "express";
import { loginUser, registerUser, registerCafeteriaEmployee, verifyEmail, getCafeteriaWorkers, updateUser } from "../controllers/userController.js";
import authMiddleware from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.post("/update", authMiddleware, updateUser);
userRouter.get("/verify-email", verifyEmail);
userRouter.get("/cafeteria/:cafeteria_id/workers", getCafeteriaWorkers);
userRouter.post("/cafeteria/employee", registerCafeteriaEmployee);

export default userRouter;