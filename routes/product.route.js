import express from "express";
import { authAdmin } from "../middlewares/adminAuth.js";
import upload from "../config/multer.js";
import {
  createProduct,
  deleteMultipleProducts,
  deleteProductByID,
  getAllFeaturedProducts,
  getAllPorudcts,
  getAllProductsByParentCatId,
  getAllProductsByParentCatName,
  getAllProductsByPrice,
  getAllProductsByRating,
  getAllProductsBySubCatId,
  getAllProductsBySubtCatName,
  getAllProductsByThirdSubCatId,
  getAllProductsCount,
  getProductById,
  getProductsByThirdSubCatName,
  updateProductById,
} from "../controllers/product.controller.js";
const productRouter = express.Router();

productRouter.post(
  "/create",
  authAdmin,
  upload.fields([
    { name: "thumbnail_image", maxCount: 1 },
    { name: "gallery_images", maxCount: 5 },
  ]),
  createProduct,
);
productRouter.get("/allProducts", getAllPorudcts);
productRouter.get("/getAllProductsByParentCatId/:id", getAllProductsByParentCatId);
productRouter.get("/getAllProductsByParentCatName/:name", getAllProductsByParentCatName);
productRouter.get("/getAllProductsBySubCatId/:id", getAllProductsBySubCatId);
productRouter.get("/getAllProductsBySubtCatName/:name", getAllProductsBySubtCatName);
productRouter.get("/getAllProductsByThirdSubCatId/:id", getAllProductsByThirdSubCatId);
productRouter.get("/getProductsByThirdSubCatName/:name", getProductsByThirdSubCatName);
productRouter.get("/getAllProductsByPrice", getAllProductsByPrice);
productRouter.get("/getAllProductsByRating", getAllProductsByRating);
productRouter.get("/getAllProductsCount", getAllProductsCount);
productRouter.get("/getAllFeaturedProduct", getAllFeaturedProducts);
productRouter.get("/getProductById/:id", getProductById);
productRouter.delete("/deleteProductById/:id", deleteProductByID);
productRouter.post("/deleteMultipleProducts", authAdmin, deleteMultipleProducts);
productRouter.post(
  "/updateProduct/:id",
  authAdmin,
  upload.fields([
    { name: "thumbnail_image", maxCount: 1 },
    { name: "gallery_images", maxCount: 5 },
  ]),
  updateProductById,
);

export default productRouter;
