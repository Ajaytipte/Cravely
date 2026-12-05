const Coupon = require('../models/Coupon');
const Restaurant = require('../models/Restaurant');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.getActiveCoupons = asyncHandler(async (req, res) => {
  const { restaurantId } = req.query;
  const now = new Date();
  const filter = {
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
  };
  if (restaurantId) {
    filter.$or = [{ restaurant: restaurantId }, { restaurant: null }];
  }
  const coupons = await Coupon.find(filter)
    .populate('restaurant', 'name slug')
    .sort({ discountValue: -1 });
  res.json({ success: true, data: { coupons } });
});

exports.getPartnerCoupons = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  const coupons = await Coupon.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: { coupons } });
});

exports.createPartnerCoupon = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.trim().toUpperCase(),
    restaurant: restaurant._id,
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, data: { coupon } });
});

exports.togglePartnerCoupon = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  const coupon = await Coupon.findOne({ _id: req.params.id, restaurant: restaurant._id });
  if (!coupon) throw new AppError('Coupon not found.', 404, 'COUPON_NOT_FOUND');

  coupon.isActive = !coupon.isActive;
  await coupon.save();
  res.json({ success: true, data: { coupon } });
});
