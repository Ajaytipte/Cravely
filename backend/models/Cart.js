const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true,
    },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    unitPrice: { type: Number, required: true, min: 0 },
    selectedVariant: {
      name: { type: String },
      price: { type: Number },
    },
    selectedAddons: [
      {
        name: { type: String },
        price: { type: Number },
      },
    ],
    quantity: { type: Number, required: true, min: 1, max: 50 },
    itemTotal: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    items: [cartItemSchema],
    couponCode: { type: String, default: '' },
    pricing: {
      subtotal: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      deliveryFee: { type: Number, default: 0 },
      packagingFee: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
