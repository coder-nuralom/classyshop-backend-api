import { Product } from "../models/product.model.js";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import mongoose from "mongoose";

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      brand,
      category,
      parent_category_id,
      parent_category_name,
      sub_category_id,
      sub_category_name,
      third_sub_category_id,
      third_sub_category_name,
      price,
      discount,
      discountType,
      countInStock,
      lowStockThreshold,
      isFeatured,
      product_ram,
      product_storage,
      product_color,
      product_size,
      product_weight,
    } = req.body;

    if (!name || !description || !category || !price || !countInStock) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    if (!req.files || !req.files.thumbnail_image || req.files.thumbnail_image.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Thumbnail image is required",
      });
    }

    // 3️⃣ Upload Thumbnail
    const thumbnailFile = req.files.thumbnail_image[0];
    const thumbnailResult = await cloudinary.uploader.upload(thumbnailFile.path, {
      folder: "products/thumbnails",
    });
    const thumbnail_image = {
      url: thumbnailResult.secure_url,
      public_id: thumbnailResult.public_id,
    };

    try {
      await fs.promises.unlink(thumbnailFile.path);
    } catch (err) {
      console.error("Failed to remove file:", file.path, err.message);
    }

    // 4️⃣ Upload Gallery Images (Optional)
    let gallery_images = [];
    if (req.files.gallery_images && req.files.gallery_images.length > 0) {
      for (let file of req.files.gallery_images) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products/gallery",
        });
        gallery_images.push({ url: result.secure_url, public_id: result.public_id });

        try {
          await fs.promises.unlink(file.path);
        } catch (err) {
          console.error("Failed to remove file:", file.path, err.message);
        }
      }
    }

    // 6️⃣ Prepare product data
    const productData = {
      name,
      description,
      brand: brand || null,
      category,
      parent_category_id: parent_category_id || null,
      parent_category_name: parent_category_name || null,
      sub_category_id: sub_category_id || null,
      sub_category_name: sub_category_name || null,
      third_sub_category_id: third_sub_category_id || null,
      third_sub_category_name: third_sub_category_name || null,
      price,
      discount: discount || 0,
      discountType: discountType || "percentage",
      countInStock,
      lowStockThreshold: lowStockThreshold || 10,
      thumbnail_image,
      gallery_images,
      isFeatured: isFeatured !== undefined ? isFeatured : false,
      product_ram: product_ram ? [].concat(product_ram).filter((item) => item !== "") : [],
      product_storage: product_storage
        ? [].concat(product_storage).filter((item) => item !== "")
        : [],
      product_color: product_color
        ? [].concat(product_color).filter((item) => item !== "")
        : [],
      product_size: product_size ? [].concat(product_size).filter((item) => item !== "") : [],
      product_weight: product_weight
        ? [].concat(product_weight).filter((item) => item !== "")
        : [],
    };

    const newProduct = new Product(productData);
    await newProduct.save();

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: newProduct,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};

// get all products
export const getAllPorudcts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments();
    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No products added yet.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find({})
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

// get all products by parent category ID
export const getAllProductsByParentCatId = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      parent_category_id: req.params.id,
    });

    if (totalProducts === 0) {
      return res.status(200).json({
        success: true,
        message: "No products found in this category.",
        products: [],
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found",
      });
    }

    const products = await Product.find({
      parent_category_id: req.params.id,
    })
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully...",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product.",
      error: error.message,
    });
  }
};

// get all products by parent category name
export const getAllProductsByParentCatName = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      parent_category_name: req.params.name,
    });

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No prouducts found with this categroy name.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find({ parent_category_name: req.params.name });

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: error.message,
    });
  }
};

// get all products by sub categroy Id
export const getAllProductsBySubCatId = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      sub_category_id: req.params.id,
    });

    if (totalProducts === 0) {
      return res.status(200).json({
        success: true,
        message: "No products found in this category.",
        products: [],
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found",
      });
    }

    const products = await Product.find({
      sub_category_id: req.params.id,
    })
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully...",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product.",
      error: error.message,
    });
  }
};

// get all products by sub category name
export const getAllProductsBySubtCatName = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      sub_category_name: req.params.name,
    });

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No prouducts found with this categroy name.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find({ sub_category_name: req.params.name });

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: error.message,
    });
  }
};

// get all products by third sub categroy Id
export const getAllProductsByThirdSubCatId = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      third_sub_category_id: req.params.id,
    });

    if (totalProducts === 0) {
      return res.status(200).json({
        success: true,
        message: "No products found in this category.",
        products: [],
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found",
      });
    }

    const products = await Product.find({
      third_sub_category_id: req.params.id,
    })
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully...",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product.",
      error: error.message,
    });
  }
};

// get all products by third sub category name
export const getProductsByThirdSubCatName = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({
      third_sub_category_name: req.params.name,
    });

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No prouducts found with this categroy name.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find({ third_sub_category_name: req.params.name });

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: error.message,
    });
  }
};

// get all products by price
export const getAllProductsByPrice = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;

    let query = {};

    if (req.query.parent_category_id !== "" && req.query.parent_category_id !== undefined) {
      query.parent_category_id = req.query.parent_category_id;
    } else if (req.query.sub_category_id !== "" && req.query.sub_category_id !== undefined) {
      query.sub_category_id = req.query.sub_category_id;
    } else if (
      req.query.third_sub_category_id !== "" &&
      req.query.third_sub_category_id !== undefined
    ) {
      query.third_sub_category_id = req.query.third_sub_category_id;
    }

    if (req.query.minPrice || req.query.maxPrice) {
      query.finalPrice = {};

      if (req.query.minPrice) {
        query.finalPrice.$gte = parseInt(req.query.minPrice);
      }

      if (req.query.maxPrice) {
        query.finalPrice.$lte = parseInt(req.query.maxPrice);
      }
    }

    const totalProducts = await Product.countDocuments(query);

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No product found.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find(query)
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Product successfully filtered by price.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to filtered product.",
      error: error.message,
    });
  }
};

// get all products by rating
export const getAllProductsByRating = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;

    let query = {};

    if (req.query.parent_category_id !== "" && req.query.parent_category_id !== undefined) {
      query.parent_category_id = req.query.parent_category_id;
    } else if (req.query.sub_category_id !== "" && req.query.sub_category_id !== undefined) {
      query.sub_category_id = req.query.sub_category_id;
    } else if (
      req.query.third_sub_category_id !== "" &&
      req.query.third_sub_category_id !== undefined
    ) {
      query.third_sub_category_id = req.query.third_sub_category_id;
    }

    if (req.query.rating) {
      query.rating = { $gte: parseFloat(req.query.rating) };
    }

    const totalProducts = await Product.countDocuments(query);

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No product found.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "page not found.",
      });
    }

    const products = await Product.find(query)
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: false,
      message: "Product successfully filtered by rating.",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to filtered product.",
      error: error.message,
    });
  }
};

// get all products count
export const getAllProductsCount = async (req, res) => {
  try {
    const productsCount = await Product.countDocuments();
    return res.status(200).json({
      success: true,
      totalProducts: productsCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to count products.",
      error: error.message,
    });
  }
};

// get all features products
export const getAllFeaturedProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perpage = parseInt(req.query.perpage) || 20;
    const totalProducts = await Product.countDocuments({ isFeatured: true });

    if (totalProducts === 0) {
      return res.status(404).json({
        success: false,
        message: "No feature product found.",
      });
    }

    const totalPages = Math.ceil(totalProducts / perpage);

    if (page > totalPages) {
      return res.status(404).json({
        success: false,
        message: "Page not found.",
      });
    }

    const products = await Product.find({ isFeatured: true })
      .populate("category")
      .skip((page - 1) * perpage)
      .limit(perpage)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      totalProducts,
      totalPages,
      page,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

// get single product by Id
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id).populate("category");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "No product found with this ID.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully.",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed to fetched product.",
    });
  }
};

// delete product by ID.
export const deleteProductByID = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (product.thumbnail_image?.public_id) {
      try {
        await cloudinary.uploader.destroy(product.thumbnail_image.public_id);
      } catch (error) {
        console.error("Thumbnail delete failed:", error.message);
      }
    }

    if (product.gallery_images && product.gallery_images.length > 0) {
      try {
        await Promise.all(
          product.gallery_images
            .filter((img) => img.public_id)
            .map((img) => cloudinary.uploader.destroy(img.public_id)),
        );
      } catch (error) {
        console.error("Gallery image delete failed:", error.message);
      }
    }

    await Product.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete Product.",
      error: error.message,
    });
  }
};

// delete multiple proudcts By array of ids
export const deleteMultipleProducts = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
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

    const products = await Product.find({ _id: { $in: ids } });

    if (!products || products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found for the provided IDs.",
      });
    }

    for (let product of products) {
      if (product.thumbnail_image?.public_id) {
        try {
          await cloudinary.uploader.destroy(product.thumbnail_image.public_id);
        } catch (error) {
          console.error(`Thumbnail delete failed for proudct ${product._id}`, error.message);
        }
      }

      if (product.gallery_images && product.gallery_images.length > 0) {
        try {
          await Promise.all(
            product.gallery_images
              .filter((img) => img.public_id)
              .map((img) => cloudinary.uploader.destroy(img.public_id)),
          );
        } catch (error) {
          console.error(
            `Gallery images delete failed for product ${product._id}:`,
            error.message,
          );
        }
      }
    }

    await Product.deleteMany({ _id: { $in: ids } });

    return res.status(200).json({
      success: true,
      message: `${products.length} product(s) deleted successfully.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete products.",
      error: error.message,
    });
  }
};

//update product by id
export const updateProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const hasBodyFields = req.body && Object.keys(req.body).length > 0;
    const hasFiles =
      req.files &&
      (req.files.thumbnail_image?.length > 0 || req.files.gallery_images?.length > 0);

    if (!hasBodyFields && !hasFiles) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update.",
      });
    }

    const {
      name,
      description,
      brand,
      category,
      parent_category_id,
      parent_category_name,
      sub_category_id,
      sub_category_name,
      third_sub_category_id,
      third_sub_category_name,
      price,
      discount,
      discountType,
      countInStock,
      lowStockThreshold,
      isFeatured,
      isActive,
      product_ram,
      product_storage,
      product_color,
      product_size,
      product_weight,
    } = req.body;

    // update basic fields
    if (name) existingProduct.name = name;
    if (description) existingProduct.description = description;
    existingProduct.brand = brand || null;
    if (category) existingProduct.category = category;
    existingProduct.parent_category_id = parent_category_id || null;
    existingProduct.parent_category_name = parent_category_name || null;
    existingProduct.sub_category_id = sub_category_id || null;
    existingProduct.sub_category_name = sub_category_name || null;
    existingProduct.third_sub_category_id = third_sub_category_id || null;
    existingProduct.third_sub_category_name = third_sub_category_name || null;
    if (price !== undefined) existingProduct.price = price;
    existingProduct.discount = discount || 0;
    existingProduct.discountType = discountType || "percentage";
    if (countInStock !== undefined) existingProduct.countInStock = countInStock;
    existingProduct.lowStockThreshold = lowStockThreshold || 10;
    existingProduct.isFeatured =
      isFeatured !== undefined ? isFeatured : existingProduct.isFeatured;
    existingProduct.isActive = isActive !== undefined ? isActive : existingProduct.isActive;

    // update array fields
    existingProduct.product_ram = product_ram
      ? [].concat(product_ram).filter((i) => i !== "")
      : existingProduct.product_ram;

    existingProduct.product_storage = product_storage
      ? [].concat(product_storage).filter((i) => i !== "")
      : existingProduct.product_storage;

    existingProduct.product_color = product_color
      ? [].concat(product_color).filter((i) => i !== "")
      : existingProduct.product_color;

    existingProduct.product_size = product_size
      ? [].concat(product_size).filter((i) => i !== "")
      : existingProduct.product_size;

    existingProduct.product_weight = product_weight
      ? [].concat(product_weight).filter((i) => i !== "")
      : existingProduct.product_weight;

    // Handle thumbnail image update
    if (req.files && req.files.thumbnail_image && req.files.thumbnail_image.length > 0) {
      const thumbnailFile = req.files.thumbnail_image[0];

      if (existingProduct.thumbnail_image?.public_id) {
        try {
          await cloudinary.uploader.destroy(existingProduct.thumbnail_image.public_id);
        } catch (error) {
          console.error("Old thumbnail delete failed:", error.message);
        }
      }

      const thumbnailResult = await cloudinary.uploader.upload(thumbnailFile.path, {
        folder: "products/thumbnails",
      });
      existingProduct.thumbnail_image = {
        url: thumbnailResult.secure_url,
        public_id: thumbnailResult.public_id,
      };

      try {
        await fs.promises.unlink(thumbnailFile.path);
      } catch (err) {
        console.error("Failed to remove thumbnail file:", err.message);
      }
    }

    // handle gallery images
    if (req.files && req.files.gallery_images && req.files.gallery_images.length > 0) {
      for (const file of req.files.gallery_images) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products/gallery",
        });

        existingProduct.gallery_images.push({
          url: result.secure_url,
          public_id: result.public_id,
        });

        try {
          await fs.promises.unlink(file.path);
        } catch (err) {
          console.error("Failed to remove gallery file:", err.message);
        }
      }
    }

    //Save updated product
    await existingProduct.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: existingProduct,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message,
    });
  }
};
