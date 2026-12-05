const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    platformName: { type: String, default: 'Cravely' },
    tagline: { type: String, default: 'Good food. Great cravings.' },
    defaultCommissionRate: { type: Number, default: 18 },
    baseDeliveryFee: { type: Number, default: 29 },
    freeDeliveryAbove: { type: Number, default: 499 },
    packagingFee: { type: Number, default: 12 },
    taxRatePercent: { type: Number, default: 5 },
    deliveryPartnerBasePay: { type: Number, default: 35 },
    supportEmail: { type: String, default: 'support@cravely.app' },
    supportPhone: { type: String, default: '+91 80 4567 8900' },
    banners: [
      {
        title: String,
        subtitle: String,
        badge: String,
        ctaText: String,
        couponCode: String,
        image: String,
        accentColor: { type: String, default: '#FF642D' },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
