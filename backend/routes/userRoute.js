import express from 'express'
import { loginUser, registerUser, verifyEmail, updatePassword, updateUserProfile, forgotPassword, resetPassword  } from '../controllers/userController.js'

const userRouter = express.Router()

userRouter.post("/register", registerUser)
userRouter.post("/login", loginUser) 
//userRouter.post("/update", updatePassword)
userRouter.get('/verify-email', verifyEmail);
userRouter.post("/update-password",updatePassword);
userRouter.post("/update-profile", updateUserProfile);  // Nueva ruta
userRouter.post("/forgot-password", forgotPassword);
userRouter.post("/reset-password", resetPassword);

export default userRouter