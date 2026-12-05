const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const PlatformSettings = require('../models/PlatformSettings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { resolveUploadedUrl } = require('../middleware/upload');

exports.getHomeData = asyncHandler(async (req, res) => {
  const [categories, popularRestaurants, topRatedRestaurants, recommendedDishes, offers, settings] =
    await Promise.all([
      Category.find({ isActive: true }).sort({ sortOrder: 1 }).limit(12),
      Restaurant.find({ approvalStatus: 'approved', isOpen: true })
        .sort({ isPopular: -1, totalOrders: -1, rating: -1 })
        .limit(8),
      Restaurant.find({ approvalStatus: 'approved', isOpen: true })
        .sort({ rating: -1, totalReviews: -1 })
        .limit(8),
      FoodItem.find({ isAvailable: true, isRecommended: true })
        .populate('restaurant', 'name slug deliveryTimeMinutes rating isOpen approvalStatus')
        .limit(12),
      Coupon.find({ isActive: true, validUntil: { $gte: new Date() } })
        .populate('restaurant', 'name slug')
        .sort({ createdAt: -1 })
        .limit(6),
      PlatformSettings.findOne({ key: 'global' }),
    ]);

  let recentlyOrderedRestaurants = [];
  if (req.user) {
    const recentOrders = await Order.find({ customer: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('restaurant');
    const seen = new Set();
    const ids = [];
    for (const ord of recentOrders) {
      const id = ord.restaurant?.toString();
      if (id && !seen.has(id)) {
        seen.add(id);
        ids.push(ord.restaurant);
      }
    }
    if (ids.length > 0) {
      recentlyOrderedRestaurants = await Restaurant.find({
        _id: { $in: ids },
        approvalStatus: 'approved',
      }).limit(6);
    }
  }

  const validRecommended = recommendedDishes.filter(
    (item) => item.restaurant && item.restaurant.approvalStatus === 'approved'
  );

  res.json({
    success: true,
    data: {
      banners: settings?.banners || [],
      categories,
      popularRestaurants,
      topRatedRestaurants,
      recommendedDishes: validRecommended,
      offers,
      recentlyOrderedRestaurants,
    },
  });
});

exports.listRestaurants = asyncHandler(async (req, res) => {
  const {
    search = '',
    cuisine = '',
    category = '',
    pureVeg,
    minRating,
    maxCost,
    sort = 'rating',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { approvalStatus: 'approved' };

  if (pureVeg === 'true') filter.isPureVeg = true;
  if (minRating) filter.rating = { $gte: Number(minRating) };
  if (maxCost) filter.avgCostForTwo = { $lte: Number(maxCost) };
  if (cuisine) {
    filter.cuisines = { $regex: cuisine, $options: 'i' };
  }

  if (category) {
    const catDoc = await Category.findOne({
      $or: [{ slug: category.toLowerCase() }, { name: new RegExp(`^${category}$`, 'i') }],
    });
    if (catDoc) {
      const restIds = await FoodItem.distinct('restaurant', { category: catDoc._id, isAvailable: true });
      filter.$or = [
        { _id: { $in: restIds } },
        { cuisines: { $regex: catDoc.name, $options: 'i' } },
      ];
    } else {
      filter.cuisines = { $regex: category, $options: 'i' };
    }
  }

  if (search && search.trim()) {
    const q = search.trim();
    const matchingFoodRestIds = await FoodItem.distinct('restaurant', {
      $or: [{ name: { $regex: q, $options: 'i' } }, { tags: { $regex: q, $options: 'i' } }],
      isAvailable: true,
    });
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { cuisines: { $regex: q, $options: 'i' } },
        { 'address.area': { $regex: q, $options: 'i' } },
        { _id: { $in: matchingFoodRestIds } },
      ],
    });
  }

  const sortMap = {
    rating: { rating: -1, totalReviews: -1 },
    delivery_time: { deliveryTimeMinutes: 1 },
    cost_low: { avgCostForTwo: 1 },
    cost_high: { avgCostForTwo: -1 },
    popular: { totalOrders: -1, rating: -1 },
  };
  const sortObj = sortMap[sort] || sortMap.rating;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort(sortObj).skip(skip).limit(limitNum),
    Restaurant.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      restaurants,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
});

exports.getRestaurantDetails = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
  const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug };

  const restaurant = await Restaurant.findOne(query);
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const [menuItems, reviews, coupons] = await Promise.all([
    FoodItem.find({ restaurant: restaurant._id })
      .populate('category', 'name slug')
      .sort({ isRecommended: -1, menuSection: 1, name: 1 }),
    Review.find({ restaurant: restaurant._id })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(20),
    Coupon.find({
      isActive: true,
      validUntil: { $gte: new Date() },
      $or: [{ restaurant: restaurant._id }, { restaurant: null }],
    }),
  ]);

  res.json({
    success: true,
    data: {
      restaurant,
      menuItems,
      reviews,
      coupons,
    },
  });
});

// Restaurant Partner Endpoints
exports.getMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('No restaurant profile found for this partner account.', 404, 'RESTAURANT_NOT_FOUND');
  }
  res.json({ success: true, data: { restaurant } });
});

exports.createOrUpdateMyRestaurant = asyncHandler(async (req, res) => {
  let restaurant = await Restaurant.findOne({ owner: req.user._id });
  const payload = { ...req.body };

  if (typeof payload.cuisines === 'string') {
    payload.cuisines = payload.cuisines.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (typeof payload.address === 'string') {
    try { payload.address = JSON.parse(payload.address); } catch (_) {}
  }
  if (typeof payload.openingHours === 'string') {
    try { payload.openingHours = JSON.parse(payload.openingHours); } catch (_) {}
  }

  if (req.files?.logo?.[0]) {
    payload.logo = await resolveUploadedUrl(req.files.logo[0], 'cravely/restaurants');
  }
  if (req.files?.coverImage?.[0]) {
    payload.coverImage = await resolveUploadedUrl(req.files.coverImage[0], 'cravely/restaurants');
  }

  if (!restaurant) {
    const slugBase = (payload.name || 'restaurant')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    restaurant = await Restaurant.create({
      ...payload,
      owner: req.user._id,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      approvalStatus: 'pending',
    });
    return res.status(201).json({ success: true, data: { restaurant } });
  }

  // Prevent partner from self-approving
  delete payload.approvalStatus;
  delete payload.commissionRate;
  Object.assign(restaurant, payload);
  await restaurant.save();

  res.json({ success: true, data: { restaurant } });
});

exports.toggleOpenStatus = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }
  restaurant.isOpen = typeof req.body.isOpen === 'boolean' ? req.body.isOpen : !restaurant.isOpen;
  await restaurant.save();
  res.json({ success: true, data: { restaurant } });
});

exports.getRestaurantAnalytics = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const orders = await Order.find({
    restaurant: restaurant._id,
    status: { $nin: ['cancelled', 'rejected'] },
  }).sort({ createdAt: -1 });

  let dailyRevenue = 0;
  let weeklyRevenue = 0;
  let monthlyRevenue = 0;
  let totalRevenue = 0;
  let deliveredCount = 0;
  const dailySeries = {};
  const dishCounts = {};

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailySeries[key] = { date: key, revenue: 0, orders: 0 };
  }

  for (const ord of orders) {
    const amt = ord.pricing?.restaurantEarnings ?? ord.pricing?.total ?? 0;
    totalRevenue += amt;
    if (ord.status === 'delivered') deliveredCount += 1;
    if (ord.createdAt >= startOfDay) dailyRevenue += amt;
    if (ord.createdAt >= startOfWeek) weeklyRevenue += amt;
    if (ord.createdAt >= startOfMonth) monthlyRevenue += amt;

    const dayKey = ord.createdAt.toISOString().slice(0, 10);
    if (dailySeries[dayKey]) {
      dailySeries[dayKey].revenue += amt;
      dailySeries[dayKey].orders += 1;
    }

    for (const item of ord.items) {
      dishCounts[item.name] = (dishCounts[item.name] || 0) + item.quantity;
    }
  }

  const topDishes = Object.entries(dishCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const totalAllOrders = await Order.countDocuments({ restaurant: restaurant._id });
  const activeOrdersCount = await Order.countDocuments({
    restaurant: restaurant._id,
    status: { $in: ['order_placed', 'restaurant_accepted', 'preparing', 'ready_for_pickup'] },
  });

  res.json({
    success: true,
    data: {
      summary: {
        dailyRevenue,
        weeklyRevenue,
        monthlyRevenue,
        totalRevenue,
        totalOrders: totalAllOrders,
        deliveredCount,
        activeOrdersCount,
        rating: restaurant.rating,
        totalReviews: restaurant.totalReviews,
        completionRate: totalAllOrders > 0 ? Math.round((orders.length / totalAllOrders) * 100) : 100,
      },
      chart: Object.values(dailySeries),
      topDishes,
    },
  });
});
