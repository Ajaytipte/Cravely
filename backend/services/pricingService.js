const Coupon = require('../models/Coupon');
const PlatformSettings = require('../models/PlatformSettings');

async function getPlatformConfig() {
  let settings = await PlatformSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSettings.create({ key: 'global' });
  }
  return settings;
}

/**
 * Server-side authoritative pricing calculation for cart & checkout.
 */
async function calculateOrderPricing({ items, restaurant, couponCode = '', settings = null }) {
  const cfg = settings || (await getPlatformConfig());
  const subtotal = items.reduce((sum, item) => sum + Number(item.itemTotal || 0), 0);

  let discount = 0;
  let appliedCoupon = null;

  if (couponCode && couponCode.trim()) {
    const code = couponCode.trim().toUpperCase();
    const now = new Date();
    const coupon = await Coupon.findOne({
      code,
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
    });

    if (
      coupon &&
      coupon.usedCount < coupon.usageLimit &&
      subtotal >= coupon.minOrderAmount &&
      (!coupon.restaurant || coupon.restaurant.toString() === restaurant._id.toString())
    ) {
      if (coupon.discountType === 'percentage') {
        discount = Math.round((subtotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount > 0) {
          discount = Math.min(discount, coupon.maxDiscount);
        }
      } else {
        discount = Math.min(coupon.discountValue, subtotal);
      }
      appliedCoupon = coupon;
    }
  }

  const baseDeliveryFee = restaurant?.deliveryFee ?? cfg.baseDeliveryFee ?? 29;
  const deliveryFee = subtotal >= (cfg.freeDeliveryAbove ?? 499) ? 0 : baseDeliveryFee;
  const packagingFee = items.length > 0 ? (cfg.packagingFee ?? 12) : 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Math.round((taxableAmount * (cfg.taxRatePercent ?? 5)) / 100);
  const total = Math.max(0, subtotal - discount + deliveryFee + packagingFee + tax);

  const commissionRate = restaurant?.commissionRate ?? cfg.defaultCommissionRate ?? 18;
  const platformCommission = Math.round((taxableAmount * commissionRate) / 100);
  const restaurantEarnings = Math.max(0, taxableAmount + packagingFee - platformCommission);
  const deliveryEarnings = cfg.deliveryPartnerBasePay ?? 35;

  return {
    pricing: {
      subtotal,
      discount,
      deliveryFee,
      packagingFee,
      tax,
      platformCommission,
      restaurantEarnings,
      deliveryEarnings,
      total,
    },
    appliedCoupon,
  };
}

module.exports = { getPlatformConfig, calculateOrderPricing };
