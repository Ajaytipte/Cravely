const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const addonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    isVeg: { type: Boolean, default: true },
  },
  { _id: true }
);

const foodItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      index: true,
    },
    menuSection: {
      type: String,
      trim: true,
      default: 'Recommended',
    },
    name: {
      type: String,
      required: [true, 'Food item name is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 1 },
    discountPrice: { type: Number, min: 0 },
    isVeg: { type: Boolean, default: true, index: true },
    isAvailable: { type: Boolean, default: true, index: true },
    isRecommended: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false },
    spiceLevel: {
      type: String,
      enum: ['mild', 'medium', 'spicy', 'none'],
      default: 'none',
    },
    preparationTime: { type: Number, default: 20 },
    tags: [{ type: String, trim: true }],
    variants: [variantSchema],
    addons: [addonSchema],
    rating: { type: Number, default: 4.4, min: 0, max: 5 },
    totalOrders: { type: Number, default: 0 },
  },
  { timestamps: true }
);

foodItemSchema.index({ name: 'text', description: 'text', tags: 'text', menuSection: 'text' });
foodItemSchema.index({ restaurant: 1, isAvailable: 1, menuSection: 1 });

module.exports = mongoose.model('FoodItem', foodItemSchema);
