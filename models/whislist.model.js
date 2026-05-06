import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    productTitle: { type: String, required: true },
    image: { type: String, required: true },
    rating: { type: String, required: true },
    price: { type: Number, required: true },
    finalPrice: { type: Number, required: true },
    discount: { type: Number, required: true },
    brand: { type: String, required: true },
  },
  { timestamps: true },
);

export const WishlistModel =
  mongoose.models.Wishlist || mongoose.model("Wishlist", wishlistSchema);
