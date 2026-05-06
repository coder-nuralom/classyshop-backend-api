import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export const generateAccessToken = async (userId) => {
  const token = jwt.sign({ id: userId }, process.env.ACCESSTOKEN_SECRET_KEY, {
    expiresIn: "2h",
  });
  return token;
};

export const generateRefreshToken = async (userId) => {
  const refreshToken = jwt.sign(
    { id: userId },
    process.env.REFRESHTOKEN_SECRET_KEY,
    { expiresIn: "7d" },
  );
  await User.findByIdAndUpdate(userId, { refreshToken });
  return refreshToken;
};
