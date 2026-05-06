import { WishlistModel } from "../models/whislist.model.js";

// add to wishlist
export const addToWhislist = async (req, res) => {
  try {
    const userId = req.userId;
    const { productId, productTitle, image, rating, price, finalPrice, discount, brand } =
      req.body;

    const existingItem = await WishlistModel.findOne({ userId, productId });

    if (existingItem) {
      return res.status(400).json({
        success: false,
        message: "Item alreay in your list.",
      });
    }

    const newWishlistItem = await WishlistModel.create({
      userId,
      productId,
      productTitle,
      image,
      rating,
      price,
      finalPrice,
      discount,
      brand,
    });

    return res.status(200).json({
      success: true,
      message: "Item added to whislist.",
      item: newWishlistItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failded to add proudct in whislist.",
    });
  }
};

// remove from wishlist
export const removeFromWishlist = async (req, res) => {
  try {
    const { id } = req.params;

    const myListItem = await WishlistModel.findById(id);
    if (!myListItem) {
      return res.status(404).json({
        success: false,
        message: "Item not found.",
      });
    }

    const deletedItem = await WishlistModel.findByIdAndDelete(id);

    return res.status(200).json({
      success: false,
      message: "Item deleted successfully.",
      deletedItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to remove from cart.",
      error: error.message,
    });
  }
};

// get wishlist products
export const getWishlistProducts = async (req, res) => {
  try {
    const userId = req.userId;
    const wishlistProducts = await WishlistModel.find({ userId });

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully..!",
      products: wishlistProducts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed to fetch products",
      error: error.message,
    });
  }
};
