const mongoose = require('mongoose');

const deliveryPartnerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    vehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'bicycle', 'ev'],
      default: 'scooter',
    },
    vehicleNumber: { type: String, trim: true, required: true },
    licenseNumber: { type: String, trim: true, required: true },
    city: { type: String, trim: true, default: 'Bengaluru' },
    zone: { type: String, trim: true, default: 'Koramangala' },
    documents: {
      aadharUrl: { type: String, default: '' },
      licenseUrl: { type: String, default: '' },
      rcUrl: { type: String, default: '' },
    },
    bankDetails: {
      accountHolder: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    isOnline: { type: Boolean, default: false, index: true },
    isAvailable: { type: Boolean, default: true },
    currentLocation: {
      lat: { type: Number, default: 12.9352 },
      lng: { type: Number, default: 77.6245 },
      updatedAt: { type: Date, default: Date.now },
    },
    currentOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    totalDeliveries: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    totalRatings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

deliveryPartnerSchema.index({ verificationStatus: 1, isOnline: 1, isAvailable: 1 });

module.exports = mongoose.model('DeliveryPartner', deliveryPartnerSchema);
