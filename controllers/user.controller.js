import bcrypt from "bcryptjs";
import crypto from "crypto";
import { User } from "../models/user.model.js";
import { sendEmail } from "../config/sendEmail.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import { generateAccessToken, generateRefreshToken } from "../utils/generateToken.js";

export const userRegister = async (req, res) => {
  try {
    let user;

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All Fields are required.",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email.",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    const otpExpiry = Date.now() + 5 * 60 * 1000;

    user = new User({
      name,
      email,
      password: hashPassword,
      otp: hashedOtp,
      otpExpiry,
    });
    await user.save();

    await sendEmail(
      email,
      "Email Verify OTP",
      `Hi ${name}. Your Email Verify OTP is:- <b>${otp}</b> It is valid for 2 minutes`,
    );

    return res.status(201).json({
      success: true,
      message: "Registered Successfully..!",
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to register user.",
      error,
    });
  }
};

export const resendOtp = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found to send OTP.",
      });
    }

    // generate new OTP
    const newOtp = Math.floor(Math.random() * 900000 + 100000).toString();
    const hashedNewOtp = crypto.createHash("sha256").update(newOtp).digest("hex");

    const otpExpiry = Date.now() + 5 * 60 * 1000;

    user.otp = hashedNewOtp;
    user.otpExpiry = otpExpiry;
    await user.save();

    await sendEmail(
      email,
      "Verify OTP",
      `Hi ${user.name}. Your OTP is <b>${newOtp}</b>. It is valid for 5 minutes`,
    );

    return res.status(200).json({
      success: false,
      message: "New OTP sent successfully..!",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to sent OTP",
      error: error.message,
    });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!otp || !email) {
      return res.status(400).json({
        success: false,
        message: "OTP and Email are required.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User Not Found.",
      });
    }

    if (!user.otp || !user.otpExpiry) {
      return res.status(409).json({
        success: false,
        message: "OTP not generated or Already Verified. If Not verified generate otp again.",
      });
    }

    if (user.otpExpiry < Date.now()) {
      return res.status(409).json({
        success: false,
        message: "OTP has Expired.Please Request For a new one.",
      });
    }

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    if (hashedOtp === user.otp) {
      user.otp = null;
      user.otpExpiry = null;
      user.verifyEmail = true;

      await user.save();

      return res.status(200).json({
        success: true,
        message: "Email Verified Successfully.",
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid Otp.",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify otp",
      error,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found with this email.",
      });
    }

    if (user.verifyEmail !== true) {
      return res.status(404).json({
        success: false,
        message: "Verify Your Email first.",
      });
    }

    if (user.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Your account has freezed. Contact to admin for solve it.",
      });
    }

    const isMatchPassword = await bcrypt.compare(password, user.password);

    if (!isMatchPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid Password.",
      });
    }

    const accessToken = await generateAccessToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);

    await User.findByIdAndUpdate(user._id, {
      last_login_data: Date.now(),
    });

    res.cookie("accessToken", accessToken, {
      httpOnly: true, // prevent javascript to access cookie
      secure: process.env.NODE_ENV === "production", // false, to get cookie in http and https.
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict", // CSRF protection
      maxAge: 2 * 60 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: `Welcome ${user.name}`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed To Login",
      error,
    });
  }
};

export const logout = async (req, res) => {
  try {
    const userId = req.userId;
    const cookieOption = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    };
    res.clearCookie("accessToken", cookieOption);
    res.clearCookie("refreshToken", cookieOption);

    await User.findByIdAndUpdate(userId, { refreshToken: null });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully..!",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed to logout",
      error,
    });
  }
};

export const uploadProfileImage = async (req, res) => {
  try {
    const userId = req.userId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found.",
      });
    }

    // delete old image
    if (user.avatar?.public_id) {
      await cloudinary.uploader.destroy(user.avatar.public_id);
    }

    // upload new Image
    let result;
    try {
      result = await cloudinary.uploader.upload(req.file.path, {
        folder: "ecommerce/user-profile",
      });
    } finally {
      await fs.promises.unlink(req.file.path);
    }

    // save to database
    user.avatar = {
      url: result.secure_url,
      public_id: result.public_id,
    };
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      avatar: user.avatar,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to upload Image.",
      error: error.message,
    });
  }
};

export const removeProfileImage = async (req, res) => {
  try {
    const userId = req.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.avatar?.public_id) {
      return res.status(400).json({
        success: false,
        message: "No image uploaded yet.",
      });
    }

    // Delete from Cloudinary
    await cloudinary.uploader.destroy(user.avatar.public_id);

    // Remove from database
    user.avatar = {
      url: null,
      public_id: null,
    };
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile image removed successfully..!",
      avatar: user.avatar,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to remove profile image.",
      error: error.message,
    });
  }
};

export const updateUserDetails = async (req, res) => {
  try {
    const userId = req.userId;
    const { name, email, mobile, password } = req.body;

    const existUser = await User.findById(userId);
    if (!existUser) {
      return res.status(404).json({
        success: false,
        message: "No User Found for update.",
      });
    }

    let verifyCode = null;
    if (email && email !== existUser.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(409).json({
          success: false,
          message: "Email already in use.",
        });
      }
      verifyCode = Math.floor(Math.random() * 900000 + 100000).toString();
    }

    let hashedVerifyCode = null;
    if (verifyCode) {
      hashedVerifyCode = crypto.createHash("sha256").update(verifyCode).digest("hex");
    }

    let hashedPassword = null;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    } else {
      hashedPassword = existUser.password;
    }

    const updateUser = await User.findByIdAndUpdate(
      userId,
      {
        name,
        mobile,
        email,
        verifyEmail: email !== existUser.email ? false : true,
        password: hashedPassword,
        otp: verifyCode ? hashedVerifyCode : null,
        otpExpiry: verifyCode ? Date.now() + 5 * 60 * 1000 : null,
      },
      { returnDocument: "after" },
    ).select("-password -otp");

    if (email && email !== existUser.email) {
      await sendEmail(
        email,
        "Verify Email",
        `Hi ${updateUser.name}. Your Email Verify OTP is:- <b>${verifyCode}</b> It is valid for 5 minutes`,
      );
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully..",
      user: updateUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update user details.",
      error: error.message,
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found with this email.",
      });
    }

    const forgotPasswordOTP = Math.floor(Math.random() * 900000 + 100000).toString();

    const hashedForgotPasswordOTP = crypto
      .createHash("sha256")
      .update(forgotPasswordOTP)
      .digest("hex");

    const forgotPasswordOTPExpiry = Date.now() + 5 * 60 * 1000;

    user.forgot_password_otp = hashedForgotPasswordOTP;
    user.forgot_password_otp_expiry = forgotPasswordOTPExpiry;
    await user.save();

    await sendEmail(
      email,
      "Verify OTP",
      `Your password recovery otp is <b>${forgotPasswordOTP}</b>. It is valid for 5 minutes.`,
    );

    return res.status(200).json({
      success: true,
      message: "OTP has sent to Your email. Please verify OTP.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to sent OTP.",
      error: error.message,
    });
  }
};

export const resendForgotPassOTP = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found to send OTP.",
      });
    }

    // generate new OTP
    const newForgotPassOTP = Math.floor(Math.random() * 900000 + 100000).toString();

    const hashedNewForgotPassOTP = crypto
      .createHash("sha256")
      .update(newForgotPassOTP)
      .digest("hex");

    const newForgotPassOTP_Expiry = Date.now() + 5 * 60 * 1000;

    user.forgot_password_otp = hashedNewForgotPassOTP;
    user.forgot_password_otp_expiry = newForgotPassOTP_Expiry;

    await user.save();

    await sendEmail(
      email,
      "Verify OTP",
      `Hi ${user.name}. Your Password Recovery OTP is <b>${newForgotPassOTP}</b>. It is valid for 5 minutes`,
    );

    return res.status(200).json({
      success: false,
      message: "New OTP sent successfully..!",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to sent OTP",
      error: error.message,
    });
  }
};

export const verifyForgotPasswordOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const existingUser = await User.findOne({ email });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "No user found.",
      });
    }

    if (!existingUser.forgot_password_otp || !existingUser.forgot_password_otp_expiry) {
      return res.status(409).json({
        success: false,
        message: "OTP not generated or already verified.",
      });
    }

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    if (existingUser.forgot_password_otp_expiry < Date.now()) {
      return res.status(409).json({
        success: false,
        message: "OTP expired.",
      });
    }

    if (hashedOtp !== existingUser.forgot_password_otp) {
      return res.status(409).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    existingUser.forgot_password_otp = null;
    existingUser.forgot_password_otp_expiry = null;

    await existingUser.save();

    return res.status(200).json({
      success: true,
      message: "OTP Verified successfylly...!",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify OTP.",
      error: error.message,
    });
  }
};

export const resetPassword = async (req, res) => {
  const { newPassword, confirmPassword, email } = req.body;

  if (!email || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Provide required fiels email,newPassword,confirmPassword",
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Password do not match.",
    });
  }
  try {
    const existingUser = await User.findOne({ email });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    existingUser.password = hashedPassword;
    await existingUser.save();

    return res.status(200).json({
      success: true,
      message: "Password Changed successfully..!",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to change password.",
      error: error.message,
    });
  }
};

export const refreshToken = async (req, res) => {
  try {
    let refreshToken = req.cookies.refreshToken;
    if (!refreshToken && req.headers.authorization?.startsWith("Bearer ")) {
      refreshToken = req.headers.authorization.split(" ")[1];
    }

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Login first.",
      });
    }

    const decodedToken = jwt.verify(refreshToken, process.env.REFRESHTOKEN_SECRET_KEY);

    const existingUser = await User.findById(decodedToken.id);
    if (!existingUser || existingUser.refreshToken !== refreshToken) {
      return res.status(403).json({
        success: false,
        message: "Invalid refreshToken",
      });
    }

    const newAccessToken = await generateAccessToken(existingUser._id);

    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });

    return res.status(200).json({
      success: true,
      message: "New Token Generated.",
      accessToken: newAccessToken,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token has expired.",
      });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "something went wrong. Network or Server down.",
      error: error.message,
    });
  }
};

export const getLoggedInUserDetails = async (req, res) => {
  try {
    const userId = req.userId;
    console.log(userId);

    const user = await User.findById(userId).select(
      "-password -otp -otpExpiry -refreshToken -forgot_password_otp -forgot_password_otp_expiry",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User details fetched successfully.",
      userData: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to get user data.",
      error: error.message,
    });
  }
};
