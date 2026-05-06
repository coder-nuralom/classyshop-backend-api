import { CartProduct } from "../models/cart.model.js";
import { User } from "../models/user.model.js";

export const addToCart = async (req, res) => {
  try {
    const userId = req.userId;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Provide Product ID",
      });
    }

    const checkItemInCart = await CartProduct.findOne({ userId, productId });

    if (checkItemInCart) {
      checkItemInCart.quantity += 1;
      await checkItemInCart.save();

      return res.status(400).json({
        success: false,
        message: "One more Item added to cart.",
      });
    }

    const newCartItem = await CartProduct.create({ productId, userId, quantity: 1 });

    await User.updateOne({ _id: userId }, { $push: { shopping_cart: productId } });

    return res.status(200).json({
      success: true,
      message: "Item added to cart.",
      newCartItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add Item in cart.",
      error: error.message,
    });
  }
};

export const getCartItems = async (req, res) => {
  try {
    const userId = req.userId;

    const cartItems = await CartProduct.find({ userId }).populate("productId");

    return res.status(200).json({
      success: true,
      message: "Items fetched sucessfully..",
      cartItems,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cart Items.",
      error: error.message,
    });
  }
};

export const updateCartItemQty = async (req, res) => {
  try {
    const userId = req.userId;
    const { _id, qty } = req.body;

    if (!_id || !qty) {
      return res.status(400).json({
        success: false,
        message: "Please provide product ID and Qty.",
      });
    }

    const updateCartItem = await CartProduct.findOneAndUpdate(
      { _id, userId },
      { quantity: qty },
    );

    return res.status(200).json({
      success: true,
      message: "Item Quantity updated.",
      item: updateCartItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update Qty.",
      error: error.message,
    });
  }
};

export const deleteCartItem = async (req, res) => {
  try {
    const userId = req.userId;
    const { _id } = req.body;

    if (!_id) {
      return res.status(400).json({
        success: false,
        message: "Please Provide ID.",
      });
    }

    const cartItem = await CartProduct.findOne({ _id, userId });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart Item not found.",
      });
    }

    await CartProduct.deleteOne({ _id, userId });

    const deletedItem = await User.updateOne(
      { _id: userId },
      { $pull: { shopping_cart: cartItem.productId } },
    );

    return res.status(200).json({
      success: true,
      message: "Item deleted Successfully..",
      deletedItem,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed to delete Item.",
      error: error.message,
    });
  }
};
