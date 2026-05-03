const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: [60],
    },
    slug: { type: String, unique: true },
    description: { type: String, maxlength: [500] },
    icon: { type: String }, // icon name / URL
    image: {
      url: { type: String },
      publicId: { type: String },
    },
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CategorySchema.index({ slug: 1 });

module.exports = mongoose.model('Category', CategorySchema);
