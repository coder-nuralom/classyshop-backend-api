import express from "express";
import upload from "../config/multer.js";
import { authAdmin } from "../middlewares/adminAuth.js";
import {
  createCategory,
  deleteCategory,
  deleteMultipleCategories,
  getAllCategories,
  getCategoryById,
  updateCategory,
} from "../controllers/category.controller.js";

const categoryRouter = express.Router();

categoryRouter.post("/create", authAdmin, upload.single("categoryImage"), createCategory);
categoryRouter.post("/update/:id", authAdmin, upload.single("categoryImage"), updateCategory);
categoryRouter.get("/all", getAllCategories);
categoryRouter.get("/:id", getCategoryById);
categoryRouter.delete("/:id", authAdmin, deleteCategory);
categoryRouter.post("/delete-multiple", authAdmin, deleteMultipleCategories);

export default categoryRouter;
