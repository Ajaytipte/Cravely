const FoodItem = require('../models/FoodItem');
const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { resolveUploadedUrl } = require('../middleware/upload');

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: { categories } });
});

exports.searchFoodItems = asyncHandler(async (req, res) => {
  const { search = '', isVeg, category, restaurantId, limit = 24 } = req.query;
  const filter = { isAvailable: true };

  if (isVeg === 'true') filter.isVeg = true;
  if (category) filter.category = category;
  if (restaurantId) filter.restaurant = restaurantId;
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { menuSection: { $regex: q, $options: 'i' } },
      { tags: { $regex: q, $options: 'i' } },
    ];
  }

  const items = await FoodItem.find(filter)
    .populate('restaurant', 'name slug logo rating deliveryTimeMinutes isOpen approvalStatus')
    .populate('category', 'name slug')
    .sort({ isRecommended: -1, totalOrders: -1 })
    .limit(Math.min(60, Number(limit)));

  const approvedItems = items.filter(
    (item) => item.restaurant && item.restaurant.approvalStatus === 'approved'
  );

  res.json({ success: true, data: { items: approvedItems } });
});

// Partner Food Management
exports.getMyMenu = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Restaurant profile not found.', 404, 'RESTAURANT_NOT_FOUND');
  }
  const items = await FoodItem.find({ restaurant: restaurant._id })
    .populate('category', 'name slug')
    .sort({ menuSection: 1, createdAt: -1 });
  res.json({ success: true, data: { items } });
});

exports.createFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Create your restaurant profile before adding dishes.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const payload = { ...req.body, restaurant: restaurant._id };
  if (typeof payload.variants === 'string') {
    try { payload.variants = JSON.parse(payload.variants); } catch (_) { payload.variants = []; }
  }
  if (typeof payload.addons === 'string') {
    try { payload.addons = JSON.parse(payload.addons); } catch (_) { payload.addons = []; }
  }
  if (typeof payload.tags === 'string') {
    payload.tags = payload.tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
  if (req.file) {
    payload.image = await resolveUploadedUrl(req.file, 'cravely/foods');
  }

  const item = await FoodItem.create(payload);
  const populated = await FoodItem.findById(item._id).populate('category', 'name slug');
  res.status(201).json({ success: true, data: { item: populated } });
});

exports.updateFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Restaurant profile not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const item = await FoodItem.findOne({ _id: req.params.id, restaurant: restaurant._id });
  if (!item) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }

  const payload = { ...req.body };
  if (typeof payload.variants === 'string') {
    try { payload.variants = JSON.parse(payload.variants); } catch (_) {}
  }
  if (typeof payload.addons === 'string') {
    try { payload.addons = JSON.parse(payload.addons); } catch (_) {}
  }
  if (typeof payload.tags === 'string') {
    payload.tags = payload.tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
  if (req.file) {
    payload.image = await resolveUploadedUrl(req.file, 'cravely/foods');
  }

  Object.assign(item, payload);
  await item.save();
  const populated = await FoodItem.findById(item._id).populate('category', 'name slug');
  res.json({ success: true, data: { item: populated } });
});

exports.deleteFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Restaurant profile not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const item = await FoodItem.findOneAndDelete({ _id: req.params.id, restaurant: restaurant._id });
  if (!item) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }
  res.json({ success: true, message: 'Food item deleted.' });
});
