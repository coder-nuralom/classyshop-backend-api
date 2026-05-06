import { Category } from "../models/category.model.js";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import mongoose from "mongoose";

export const createCategory = async (req, res) => {
  try {
    const { name, parentCategoryId } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const existingCategory = await Category.findOne({
      name: name.trim().toLowerCase(),
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category already Exists.",
      });
    }

    if (parentCategoryId && !mongoose.Types.ObjectId.isValid(parentCategoryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid parent category id",
      });
    }

    let parentCategoryName = null;

    if (parentCategoryId) {
      const parentCategory = await Category.findById(parentCategoryId);
      if (!parentCategory) {
        return res.status(404).json({
          success: false,
          message: "Parent Category not found.",
        });
      }
      parentCategoryName = parentCategory.name;
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Category image is required.",
      });
    }

    let result;
    try {
      result = await cloudinary.uploader.upload(req.file.path, {
        folder: "ecommerce/categories",
      });
    } finally {
      await fs.promises.unlink(req.file.path);
    }

    const category = await Category.create({
      name,
      parentCategoryName,
      parentCategoryId: parentCategoryId || null,
      image: {
        url: result.secure_url,
        public_id: result.public_id,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully..!",
      newCategory: category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create new category.",
      error: error.message,
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, parentCategoryId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    if (name && name.trim().toLowerCase() !== category.name) {
      const existingCategory = await Category.findOne({
        name: name.trim().toLowerCase(),
      });
      if (existingCategory) {
        return res.status(409).json({
          success: false,
          message: "Another category with this name already exists",
        });
      }
      category.name = name;
    }

    if (parentCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(parentCategoryId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid parent category id",
        });
      }

      const parentCategory = await Category.findById(parentCategoryId);
      if (!parentCategory) {
        return res.status(404).json({
          success: false,
          message: "Parent Category not found",
        });
      }
      category.parentCategoryId = parentCategoryId;
      category.parentCategoryName = parentCategory.name;
    } else if (parentCategoryId === null || parentCategoryId === "") {
      category.parentCategoryId = null;
      category.parentCategoryName = null;
    }

    if (req.file) {
      if (category.image?.public_id) {
        await cloudinary.uploader.destroy(category.image.public_id);
      }

      let result;
      try {
        result = await cloudinary.uploader.upload(req.file.path, {
          folder: "ecommerce/categories",
        });
      } finally {
        await fs.promises.unlink(req.file.path);
      }

      category.image = {
        url: result.secure_url,
        public_id: result.public_id,
      };
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      updatedCategory: category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update category.",
      error: error.message,
    });
  }
};

export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find().select("-__v").lean();

    const categoryMap = {};
    const rootCategories = [];

    categories.forEach((category) => {
      categoryMap[category._id] = { ...category, children: [] };
    });

    categories.forEach((category) => {
      if (category.parentCategoryId && categoryMap[category.parentCategoryId]) {
        categoryMap[category.parentCategoryId].children.push(categoryMap[category._id]);
      } else {
        rootCategories.push(categoryMap[category._id]);
      }
    });

    Object.values(categoryMap).forEach((category) => {
      category.sub_count = category.children.length;
    });

    return res.status(200).json({
      success: true,
      message: "Fetched all categories successfully..",
      root_category_count: rootCategories.length,
      total_category_count: categories.length,
      categories: rootCategories,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Categories.",
      error: error.message,
    });
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Id",
      });
    }
    const category = await Category.findById(id).select("-__v").lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "No category Found.",
      });
    }

    const sub_category_count = await Category.countDocuments({
      parentCategoryId: id,
    });

    return res.status(200).json({
      success: true,
      message: "Category found successfully..!",
      sub_category_count,
      category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch category.",
      error: error.message,
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Category Id.",
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    const childCategory = await Category.findOne({ parentCategoryId: id });

    if (childCategory) {
      return res.status(400).json({
        success: false,
        message: "Delete subcategories first.",
      });
    }

    if (category.image?.public_id) {
      await cloudinary.uploader.destroy(category.image.public_id);
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete category.",
      error: error.message,
    });
  }
};

export const deleteMultipleCategories = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Categories ids are required.",
      });
    }

    const invalidId = ids.find((id) => !mongoose.Types.ObjectId.isValid(id));
    if (invalidId) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id found.",
      });
    }

    const categories = await Category.find({ _id: { $in: ids } });
    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Categories not found",
      });
    }

    const childCategory = await Category.findOne({
      parentCategoryId: { $in: ids },
    });

    if (childCategory) {
      return res.status(400).json({
        success: false,
        message: "Some categories have subcategories. Delete them first.",
      });
    }

    for (const category of categories) {
      if (category.image?.public_id) {
        await cloudinary.uploader.destroy(category.image.public_id);
      }
    }

    await Category.deleteMany({ _id: { $in: ids } });

    return res.status(200).json({
      success: true,
      message: "Categories deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete categories.",
      error: error.message,
    });
  }
};
