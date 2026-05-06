import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
  },
  orderId: {
    type: String,
    unique: true,
    required: [true, "Provide orderId"],
  },
  productId: {
    type: mongoose.Schema.ObjectId,
    ref: "product",
  },
  product_details: {
    name: String,
    image: Array,
  },
  paymentId: {
    type: String,
    default: "",
  },
  delivery_address: {
    type: mongoose.Schema.ObjectId,
    ref: "address",
  },
  subtotalAmount: {
    type: Number,
    default: 0,
  },
  totalAmount: {
    type: Number,
    default: 0,
  },
});

export const Orders =
  mongoose.models.orders || mongoose.model("Orders", orderSchema);
