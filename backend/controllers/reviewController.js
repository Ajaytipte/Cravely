const Review = require('../models/Review');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const DeliveryPartner = require('../models/DeliveryPartner');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.createReview = asyncHandler(async (req, res) => {
  const { orderId, restaurantRating, deliveryRating, comment = '', tags = [] } = req.body;

  const order = await Order.findOne({ _id: orderId, customer: req.user._id });
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  if (order.status !== 'delivered') {
    throw new AppError('You can only review delivered orders.', 400, 'ORDER_NOT_DELIVERED');
  }

  const existing = await Review.findOne({ order: order._id });
  if (existing) {
    throw new AppError('You have already reviewed this order.', 409, 'ALREADY_REVIEWED');
  }

  const review = await Review.create({
    user: req.user._id,
    order: order._id,
    restaurant: order.restaurant,
    deliveryPartner: order.deliveryPartner || null,
    restaurantRating: Number(restaurantRating),
    deliveryRating: deliveryRating ? Number(deliveryRating) : undefined,
    comment,
    tags,
  });

  order.isRated = true;
  await order.save();

  // Recalculate restaurant rating
  const restReviews = await Review.find({ restaurant: order.restaurant });
  const avgRestRating =
    restReviews.reduce((sum, r) => sum + r.restaurantRating, 0) / restReviews.length;
  await Restaurant.findByIdAndUpdate(order.restaurant, {
    rating: Number(avgRestRating.toFixed(1)),
    totalReviews: restReviews.length,
  });

  // Recalculate delivery partner rating
  if (order.deliveryPartner && deliveryRating) {
    const partnerReviews = await Review.find({
      deliveryPartner: order.deliveryPartner,
      deliveryRating: { $exists: true },
    });
    if (partnerReviews.length > 0) {
      const avgDeliv =
        partnerReviews.reduce((sum, r) => sum + (r.deliveryRating || 5), 0) / partnerReviews.length;
      await DeliveryPartner.findByIdAndUpdate(order.deliveryPartner, {
        rating: Number(avgDeliv.toFixed(1)),
        totalRatings: partnerReviews.length,
      });
    }
  }

  const populated = await Review.findById(review._id).populate('user', 'name avatar');
  res.status(201).json({ success: true, data: { review: populated } });
});

exports.getRestaurantReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ restaurant: req.params.restaurantId })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { reviews } });
});
