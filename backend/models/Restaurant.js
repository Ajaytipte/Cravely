const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: 600,
    },
    logo: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    cuisines: [{ type: String, trim: true }],
    address: {
      line1: { type: String, required: true, trim: true },
      area: { type: String, trim: true, default: '' },
      city: { type: String, required: true, trim: true },
      pincode: { type: String, trim: true, default: '' },
      lat: { type: Number, default: 12.9352 },
      lng: { type: Number, default: 77.6245 },
    },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    openingHours: {
      open: { type: String, default: '09:00' },
      close: { type: String, default: '23:00' },
      days: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
    },
    deliveryTimeMinutes: { type: Number, default: 30, min: 10, max: 120 },
    deliveryFee: { type: Number, default: 29, min: 0 },
    minOrderAmount: { type: Number, default: 99, min: 0 },
    avgCostForTwo: { type: Number, default: 450, min: 50 },
    isPureVeg: { type: Boolean, default: false, index: true },
    rating: { type: Number, default: 4.3, min: 0, max: 5, index: true },
    totalReviews: { type: Number, default: 0 },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    isOpen: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isPopular: { type: Boolean, default: false },
    offerBanner: { type: String, default: '' },
    commissionRate: { type: Number, default: 18, min: 0, max: 50 },
    totalOrders: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    fssaiLicense: { type: String, default: '' },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 'text', cuisines: 'text', 'address.area': 'text', 'address.city': 'text' });
restaurantSchema.index({ approvalStatus: 1, isOpen: 1, rating: -1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
