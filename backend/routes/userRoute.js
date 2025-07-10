import express from 'express';
import { loginUser, registerUser, registerCafeteriaEmployee, updatePassword, verifyEmail, getCafeteriaWorkers } from '../controllers/userController.js';

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.post("/update", updatePassword);
userRouter.get('/verify-email', verifyEmail);
userRouter.get('/cafeteria/:cafeteria_id/workers', getCafeteriaWorkers);
userRouter.post('/cafeteria/employee', registerCafeteriaEmployee);

export default userRouter;