const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const DeliveryPartner = require('../models/DeliveryPartner');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const SupportTicket = require('../models/SupportTicket');
const Payment = require('../models/Payment');
const PlatformSettings = require('../models/PlatformSettings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendNotification } = require('../services/notificationService');

exports.getOverviewAnalytics = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalRestaurants,
    pendingRestaurants,
    totalDeliveryPartners,
    pendingPartners,
    totalOrders,
    orders,
    openTickets,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ approvalStatus: 'pending' }),
    DeliveryPartner.countDocuments(),
    DeliveryPartner.countDocuments({ verificationStatus: 'pending' }),
    Order.countDocuments(),
    Order.find({ status: { $nin: ['cancelled', 'rejected'] } })
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 }),
    SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
  ]);

  let totalRevenue = 0;
  let totalCommission = 0;
  const dailyMap = {};
  const restPerf = {};

  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    dailyMap[d] = { date: d, revenue: 0, commission: 0, orders: 0 };
  }

  for (const ord of orders) {
    const total = ord.pricing?.total || 0;
    const comm = ord.pricing?.platformCommission || 0;
    totalRevenue += total;
    totalCommission += comm;

    const day = ord.createdAt.toISOString().slice(0, 10);
    if (dailyMap[day]) {
      dailyMap[day].revenue += total;
      dailyMap[day].commission += comm;
      dailyMap[day].orders += 1;
    }

    if (ord.restaurant) {
      const rId = ord.restaurant._id.toString();
      if (!restPerf[rId]) {
        restPerf[rId] = { id: rId, name: ord.restaurant.name, orders: 0, revenue: 0 };
      }
      restPerf[rId].orders += 1;
      restPerf[rId].revenue += total;
    }
  }

  const topRestaurants = Object.values(restPerf).sort((a, b) => b.revenue - a.revenue).slice(0, 6);

  res.json({
    success: true,
    data: {
      metrics: {
        totalCustomers,
        totalRestaurants,
        pendingRestaurants,
        totalDeliveryPartners,
        pendingPartners,
        totalOrders,
        totalRevenue,
        totalCommission,
        openTickets,
      },
      salesChart: Object.values(dailyMap),
      topRestaurants,
    },
  });
});

exports.getCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).select('-password');
  res.json({ success: true, data: { customers } });
});

exports.toggleCustomerBlock = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  user.isBlocked = !user.isBlocked;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, data: { user } });
});

exports.getAllRestaurants = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status ? { approvalStatus: status } : {};
  const restaurants = await Restaurant.find(filter)
    .populate('owner', 'name email phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { restaurants } });
});

exports.updateRestaurantApproval = asyncHandler(async (req, res) => {
  const { approvalStatus, rejectionReason = '', commissionRate, isFeatured, isPopular } = req.body;
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  if (approvalStatus) restaurant.approvalStatus = approvalStatus;
  if (rejectionReason !== undefined) restaurant.rejectionReason = rejectionReason;
  if (commissionRate !== undefined) restaurant.commissionRate = Number(commissionRate);
  if (typeof isFeatured === 'boolean') restaurant.isFeatured = isFeatured;
  if (typeof isPopular === 'boolean') restaurant.isPopular = isPopular;

  await restaurant.save();

  if (approvalStatus) {
    await sendNotification({
      userId: restaurant.owner,
      title: `Restaurant ${approvalStatus === 'approved' ? 'Approved!' : 'Status Updated'}`,
      message:
        approvalStatus === 'approved'
          ? `Congratulations! ${restaurant.name} is now live on Cravely.`
          : `Your restaurant ${restaurant.name} status is ${approvalStatus}. ${rejectionReason}`,
      type: 'approval',
      relatedId: restaurant._id,
    });
  }

  res.json({ success: true, data: { restaurant } });
});

exports.getAllDeliveryPartners = asyncHandler(async (req, res) => {
  const partners = await DeliveryPartner.find()
    .populate('user', 'name email phone isBlocked')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { partners } });
});

exports.updateDeliveryPartnerVerification = asyncHandler(async (req, res) => {
  const { verificationStatus, rejectionReason = '' } = req.body;
  const partner = await DeliveryPartner.findById(req.params.id);
  if (!partner) throw new AppError('Delivery partner not found.', 404, 'PARTNER_NOT_FOUND');

  partner.verificationStatus = verificationStatus;
  partner.rejectionReason = rejectionReason;
  await partner.save();

  await sendNotification({
    userId: partner.user,
    title: `Delivery Account ${verificationStatus === 'approved' ? 'Verified' : 'Updated'}`,
    message:
      verificationStatus === 'approved'
        ? 'Your Cravely delivery partner account is verified! You can now go online.'
        : `Verification status: ${verificationStatus}. ${rejectionReason}`,
    type: 'approval',
    relatedId: partner._id,
  });

  res.json({ success: true, data: { partner } });
});

exports.getAllOrders = asyncHandler(async (req, res) => {
  const { status, refundStatus } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (refundStatus) filter.refundStatus = refundStatus;

  const orders = await Order.find(filter)
    .populate('customer', 'name email phone')
    .populate('restaurant', 'name slug')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, data: { orders } });
});

exports.processOrderRefund = asyncHandler(async (req, res) => {
  const { refundStatus = 'completed', refundAmount } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  order.refundStatus = refundStatus;
  order.refundAmount = refundAmount ?? order.pricing.total;
  if (refundStatus === 'completed') {
    order.paymentStatus = 'refunded';
    await Payment.findOneAndUpdate(
      { order: order._id },
      { status: 'refunded', refundAmount: order.refundAmount, refundId: `rfnd_${Date.now()}` }
    );
  }
  await order.save();

  await sendNotification({
    userId: order.customer,
    title: `Refund ${refundStatus} for ${order.orderNumber}`,
    message: `Refund of ₹${order.refundAmount} is marked as ${refundStatus}.`,
    type: 'order',
    relatedId: order._id,
  });

  res.json({ success: true, data: { order } });
});

// Categories CRUD
exports.getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: { categories } });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, image, description, sortOrder } = req.body;
  const slug = (req.body.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const category = await Category.create({ name, slug, image, description, sortOrder: sortOrder || 0 });
  res.status(201).json({ success: true, data: { category } });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  res.json({ success: true, data: { category } });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Category deleted.' });
});

// Coupons CRUD
exports.getAllCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().populate('restaurant', 'name').sort({ createdAt: -1 });
  res.json({ success: true, data: { coupons } });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.trim().toUpperCase(),
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, data: { coupon } });
});

exports.updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!coupon) throw new AppError('Coupon not found.', 404, 'COUPON_NOT_FOUND');
  res.json({ success: true, data: { coupon } });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Coupon deleted.' });
});

// Support Tickets
exports.getAllTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find()
    .populate('user', 'name email phone')
    .populate('order', 'orderNumber status pricing.total')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { tickets } });
});

exports.updateTicket = asyncHandler(async (req, res) => {
  const { status, adminResponse } = req.body;
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');

  if (status) ticket.status = status;
  if (adminResponse !== undefined) ticket.adminResponse = adminResponse;
  ticket.resolvedBy = req.user._id;
  await ticket.save();

  await sendNotification({
    userId: ticket.user,
    title: `Support Ticket Updated`,
    message: `Your ticket "${ticket.subject}" is now ${ticket.status}. ${adminResponse || ''}`,
    type: 'system',
    relatedId: ticket._id,
  });

  res.json({ success: true, data: { ticket } });
});

// Platform Settings
exports.getPlatformSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSettings.findOne({ key: 'global' });
  if (!settings) settings = await PlatformSettings.create({ key: 'global' });
  res.json({ success: true, data: { settings } });
});

exports.updatePlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSettings.findOneAndUpdate(
    { key: 'global' },
    { $set: req.body },
    { new: true, upsert: true }
  );
  res.json({ success: true, data: { settings } });
});
