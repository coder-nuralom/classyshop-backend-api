import express from "express";
import upload from "../config/multer.js";
import {
  forgotPassword,
  getLoggedInUserDetails,
  login,
  logout,
  refreshToken,
  removeProfileImage,
  resendForgotPassOTP,
  resendOtp,
  resetPassword,
  updateUserDetails,
  uploadProfileImage,
  userRegister,
  verifyForgotPasswordOTP,
  verifyOtp,
} from "../controllers/user.controller.js";
import { userAuth } from "../middlewares/userAuth.js";

const userRouter = express.Router();

userRouter.post("/register", userRegister);
userRouter.post("/resend-otp", resendOtp);
userRouter.post("/verify-otp", verifyOtp);
userRouter.post("/login", login);
userRouter.get("/logout", userAuth, logout);
userRouter.post("/upload", userAuth, upload.single("profileImage"), uploadProfileImage);
userRouter.delete("/delete-profile", userAuth, removeProfileImage);
userRouter.put("/update-profile", userAuth, updateUserDetails);
userRouter.post("/forgot-password", forgotPassword);
userRouter.post("/resent-forgot-password-otp", resendForgotPassOTP);
userRouter.post("/verify-forgotpassword-otp", verifyForgotPasswordOTP);
userRouter.post("/reset-password", resetPassword);
userRouter.post("/refreshToken", refreshToken);
userRouter.get("/user-details", userAuth, getLoggedInUserDetails);

export default userRouter;
