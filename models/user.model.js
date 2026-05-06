import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Please Provide your name"] },
    email: {
      type: String,
      unique: true,
      lowercase: true,
      required: [true, "Enter Email"],
    },
    password: { type: String, required: [true, "Please Enter Password"] },
    otp: { type: String, default: null },
    otpExpiry: { type: Date, default: null },
    accessToken: { type: String, default: null },
    refreshToken: { type: String, default: null },
    mobile: { type: String, default: null },
    verifyEmail: { type: Boolean, default: false },
    last_login_data: { type: Date, default: null },
    forgot_password_otp: { type: String, default: null },
    forgot_password_otp_expiry: { type: Date, default: null },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Suspended"],
      default: "Active",
    },
    avatar: {
      url: { type: String, default: null },
      public_id: { type: String, default: null },
    },
    address_details: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "address",
      },
    ],
    shopping_cart: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CartProduct",
      },
    ],
    orderHistory: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "order",
      },
    ],

    role: {
      type: String,
      enum: ["ADMIN", "USER"],
      default: "USER",
    },
  },
  { timestamps: true },
);

export const User = mongoose.models.user || mongoose.model("User", userSchema);
