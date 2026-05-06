import mongoose from "mongoose";
import slugify from "slugify";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
      unique: true,
    },
    slug: { type: String, unique: true },
    parentCategoryName: { type: String, default: null },
    parentCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    image: {
      url: { type: String, default: null },
      public_id: { type: String, default: null },
    },
  },
  { timestamps: true },
);

categorySchema.pre("save", async function () {
  if (!this.isModified("name")) return;
  let slug = slugify(this.name, { lower: true, strict: true, replacement: "-" });
  let slugExists = await Category.findOne({ slug });

  let count = 1;
  while (slugExists) {
    slug = slugify(this.name, { lower: true, strict: true, replacement: "-" }) + "-" + count;
    slugExists = await Category.findOne({ slug });
    count++;
  }
  this.slug = slug;
});

export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
