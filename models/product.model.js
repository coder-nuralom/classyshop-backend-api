import mongoose from "mongoose";
import slugify from "slugify";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, index: true, required: true },
    description: { type: String, required: true, trim: true },
    sku: { type: String, unique: true, trim: true, sparse: true, uppercase: true },
    slug: { type: String, unique: true, sparse: true, lowercase: true, index: true },

    thumbnail_image: {
      url: { type: String, required: true },
      public_id: { type: String, required: true },
    },
    gallery_images: [
      {
        url: { type: String, required: false },
        public_id: { type: String, required: false },
      },
    ],

    brand: { type: String, default: null, trim: true, index: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    parent_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      index: true,
    },
    parent_category_name: { type: String, default: null, index: true },
    sub_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    sub_category_name: { type: String, default: null, index: true },
    third_sub_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    third_sub_category_name: { type: String, default: null, index: true },

    price: { type: Number, default: 0, min: 0, required: true },
    finalPrice: { type: Number, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
    },

    countInStock: { type: Number, required: true, min: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },

    product_ram: [{ type: String, default: null }],
    product_storage: [{ type: String, default: null }],
    product_color: [{ type: String, default: null }],
    product_size: [{ type: String, default: null }],
    product_weight: [{ type: String, default: null }],

    meta_title: { type: String, trim: true },
    meta_description: { type: String, trim: true },
    meta_keywords: [{ type: String }],

    barcode: { type: String, unique: true, sparse: true },

    views: { type: Number, default: 0 },
    purchases: { type: Number, default: 0 },
  },
  { timestamps: true },
);

productSchema.pre("save", async function () {
  // 1️⃣ SLUG GENERATION
  if (this.isModified("name") || !this.slug) {
    let slug = slugify(this.name, { lower: true, strict: true, replacement: "-" });

    // Check if slug already exists
    let slugExists = await mongoose.model("Product").findOne({ slug, _id: { $ne: this._id } });

    let count = 1;
    while (slugExists) {
      slug = slugify(this.name, { lower: true, strict: true, replacement: "-" }) + "-" + count;
      slugExists = await mongoose.model("Product").findOne({ slug, _id: { $ne: this._id } });
      count++;
    }

    this.slug = slug;
  }

  // 2️⃣ SKU GENERATION (শুধু নতুন product এর জন্য)
  if (!this.sku) {
    this.sku = await generateUniqueSKU(this.category_id, this.brand);
  }

  // 3️⃣ FINAL PRICE CALCULATION
  if (
    this.isModified("price") ||
    this.isModified("discount") ||
    this.isModified("discountType")
  ) {
    const calculatedPrice =
      this.discountType === "percentage"
        ? this.price - (this.price * this.discount) / 100
        : this.price - this.discount;

    this.finalPrice = Math.floor(calculatedPrice);

    // Negative price check
    this.finalPrice = this.finalPrice < 0 ? 0 : this.finalPrice;
  }

  // 4️⃣ META DATA GENERATION
  if (this.isModified("name") || !this.meta_title) {
    this.meta_title = `${this.name} | MyShop`;
  }

  if (this.isModified("description") || !this.meta_description) {
    this.meta_description = this.description.substring(0, 160);
  }

  if (this.isModified("name") || !this.meta_keywords || this.meta_keywords.length === 0) {
    this.meta_keywords = this.name
      .toLowerCase()
      .split(" ")
      .filter((w) => w.length > 2);
  }
});

// ✅ SKU GENERATION FUNCTION
async function generateUniqueSKU(categoryId, brand) {
  let attempts = 0;

  while (attempts < 5) {
    const brandCode = brand ? brand.substring(0, 3).toUpperCase() : "GEN";
    const timestamp = Date.now().toString().slice(-5);
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");

    const sku = `${brandCode}-${timestamp}-${random}`;
    const exists = await mongoose.model("Product").findOne({ sku });
    if (!exists) return sku;

    attempts++;
  }

  throw new Error("Failed to generate unique SKU");
}

export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
