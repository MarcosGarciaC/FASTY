import express from 'express'
import { loginUser, registerUser, verifyEmail, updatePassword, updateUser } from '../controllers/userController.js'

const userRouter = express.Router()

userRouter.post("/register", registerUser)
userRouter.post("/login", loginUser) 
userRouter.get('/verify-email', verifyEmail)
userRouter.post("/update-password", updatePassword)
userRouter.put("/update", updateUser)

export default userRouter