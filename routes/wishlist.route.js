import express from "express";
import {
  addToWhislist,
  getWishlistProducts,
  removeFromWishlist,
} from "../controllers/whislist.controller.js";
import { userAuth } from "../middlewares/userAuth.js";
const wishlistRouter = express.Router();

wishlistRouter.post("/add", userAuth, addToWhislist);
wishlistRouter.delete("/delete/:id", userAuth, removeFromWishlist);
wishlistRouter.get("/products", userAuth, getWishlistProducts);

export default wishlistRouter;
