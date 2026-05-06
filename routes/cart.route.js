import express from "express";
import { userAuth } from "../middlewares/userAuth.js";
import {
  addToCart,
  deleteCartItem,
  getCartItems,
  updateCartItemQty,
} from "../controllers/cart.controller.js";
const cartRouter = express.Router();

cartRouter.post("/addToCart", userAuth, addToCart);
cartRouter.get("/getCartItems", userAuth, getCartItems);
cartRouter.put("/update-quantity", userAuth, updateCartItemQty);
cartRouter.delete("/delete-item", userAuth, deleteCartItem);

export default cartRouter;
