const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Address = require('../models/Address');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const DeliveryPartner = require('../models/DeliveryPartner');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderPricing } = require('../services/pricingService');
const { sendNotification } = require('../services/notificationService');
const {
  emitToUser,
  emitToRestaurant,
  emitToOrder,
  emitToOnlineDelivery,
  emitToAdmins,
} = require('../services/socketService');

function generateOrderNumber() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `CRV-${rand}`;
}

exports.placeOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    deliveryAddress: rawAddress,
    deliveryInstructions = '',
    contactPhone,
    paymentMethod = 'cod',
    idempotencyKey,
  } = req.body;

  // Prevent duplicate order creation via idempotency key
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey, customer: req.user._id })
      .populate('restaurant', 'name logo address phone deliveryTimeMinutes');
    if (existing) {
      return res.status(200).json({ success: true, data: { order: existing, duplicatePrevented: true } });
    }
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0 || !cart.restaurant) {
    throw new AppError('Your cart is empty.', 400, 'EMPTY_CART');
  }

  const restaurant = await Restaurant.findById(cart.restaurant);
  if (!restaurant || restaurant.approvalStatus !== 'approved' || !restaurant.isOpen) {
    throw new AppError('Restaurant is currently closed or unavailable.', 400, 'RESTAURANT_UNAVAILABLE');
  }

  let resolvedAddress = rawAddress;
  if (addressId) {
    const addrDoc = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!addrDoc) throw new AppError('Selected delivery address not found.', 404, 'ADDRESS_NOT_FOUND');
    resolvedAddress = {
      label: addrDoc.label,
      recipientName: addrDoc.recipientName || req.user.name,
      line1: addrDoc.line1,
      line2: addrDoc.line2,
      landmark: addrDoc.landmark,
      city: addrDoc.city,
      pincode: addrDoc.pincode,
      contactPhone: addrDoc.contactPhone,
      lat: addrDoc.lat,
      lng: addrDoc.lng,
    };
  }

  if (!resolvedAddress?.line1 || !resolvedAddress?.city) {
    throw new AppError('Delivery address line1 and city are required.', 400, 'MISSING_ADDRESS');
  }

  // Re-verify food item availability and prices server-side
  const verifiedItems = [];
  for (const cartItem of cart.items) {
    const food = await FoodItem.findById(cartItem.foodItem);
    if (!food || !food.isAvailable) {
      throw new AppError(`"${cartItem.name}" is no longer available.`, 400, 'ITEM_UNAVAILABLE');
    }
    let unitBase = food.discountPrice && food.discountPrice > 0 ? food.discountPrice : food.price;
    if (cartItem.selectedVariant?.name) {
      const v = food.variants.find((x) => x.name === cartItem.selectedVariant.name);
      if (v) unitBase = v.price;
    }
    let addonsSum = 0;
    const verifiedAddons = [];
    for (const a of cartItem.selectedAddons || []) {
      const found = food.addons.find((x) => x.name === a.name);
      if (found) {
        verifiedAddons.push({ name: found.name, price: found.price });
        addonsSum += found.price;
      }
    }
    const unitPrice = unitBase + addonsSum;
    verifiedItems.push({
      foodItem: food._id,
      name: food.name,
      image: food.image,
      isVeg: food.isVeg,
      unitPrice,
      selectedVariant: cartItem.selectedVariant,
      selectedAddons: verifiedAddons,
      quantity: cartItem.quantity,
      itemTotal: unitPrice * cartItem.quantity,
    });
  }

  const { pricing, appliedCoupon } = await calculateOrderPricing({
    items: verifiedItems,
    restaurant,
    couponCode: cart.couponCode,
  });

  if (pricing.subtotal < (restaurant.minOrderAmount || 0)) {
    throw new AppError(
      `Minimum order amount for ${restaurant.name} is ₹${restaurant.minOrderAmount}.`,
      400,
      'MIN_ORDER_NOT_MET'
    );
  }

  const estimatedDeliveryAt = new Date(Date.now() + (restaurant.deliveryTimeMinutes + 10) * 60 * 1000);
  const initialStatus = 'order_placed';

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: req.user._id,
    restaurant: restaurant._id,
    items: verifiedItems,
    deliveryAddress: resolvedAddress,
    deliveryInstructions,
    contactPhone: contactPhone || resolvedAddress.contactPhone || req.user.phone || '9999999999',
    pricing,
    couponCode: appliedCoupon ? appliedCoupon.code : '',
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
    status: initialStatus,
    statusHistory: [
      {
        status: initialStatus,
        note: 'Order placed by customer',
        updatedBy: req.user._id,
      },
    ],
    estimatedDeliveryAt,
    riderLocation: {
      lat: restaurant.address?.lat || 12.9352,
      lng: restaurant.address?.lng || 77.6245,
      updatedAt: new Date(),
    },
    ...(idempotencyKey ? { idempotencyKey } : {}),
  });

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    method: paymentMethod,
    amount: pricing.total,
    status: paymentMethod === 'cod' ? 'created' : 'created',
  });
  order.paymentRef = payment._id;
  await order.save();

  if (appliedCoupon) {
    await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usedCount: 1 } });
  }

  // Increment item order counts
  for (const item of verifiedItems) {
    await FoodItem.findByIdAndUpdate(item.foodItem, { $inc: { totalOrders: item.quantity } });
  }

  // Clear cart for COD immediately; for Razorpay, clear upon order creation as well
  cart.items = [];
  cart.restaurant = null;
  cart.couponCode = '';
  cart.pricing = { subtotal: 0, discount: 0, deliveryFee: 0, packagingFee: 0, tax: 0, total: 0 };
  await cart.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('restaurant', 'name slug logo address phone deliveryTimeMinutes')
    .populate('customer', 'name phone email');

  // Real-time notifications
  emitToRestaurant(restaurant._id, 'order:new', populatedOrder);
  emitToAdmins('order:new', populatedOrder);
  await sendNotification({
    userId: restaurant.owner,
    title: `New Order ${order.orderNumber}`,
    message: `You received a new order worth ₹${pricing.total} from ${req.user.name}.`,
    type: 'order',
    relatedId: order._id,
  });
  await sendNotification({
    userId: req.user._id,
    title: `Order ${order.orderNumber} Placed`,
    message: `Your order at ${restaurant.name} has been placed and is awaiting confirmation.`,
    type: 'order',
    relatedId: order._id,
  });

  res.status(201).json({ success: true, data: { order: populatedOrder, payment } });
});

exports.getCustomerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id })
    .populate('restaurant', 'name slug logo address deliveryTimeMinutes')
    .populate({
      path: 'deliveryPartner',
      populate: { path: 'user', select: 'name phone' },
    })
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { orders } });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('restaurant', 'name slug logo address phone deliveryTimeMinutes owner')
    .populate('customer', 'name phone email')
    .populate({
      path: 'deliveryPartner',
      populate: { path: 'user', select: 'name phone avatar' },
    });

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  const isCustomer = order.customer._id.toString() === req.user._id.toString();
  const isOwner = order.restaurant?.owner?.toString() === req.user._id.toString();
  const isAssignedRider = order.deliveryPartner?.user?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  const isDeliveryCheckingPool = req.user.role === 'delivery_partner' && order.status === 'ready_for_pickup';

  if (!isCustomer && !isOwner && !isAssignedRider && !isAdmin && !isDeliveryCheckingPool) {
    throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
  }

  res.json({ success: true, data: { order } });
});

exports.cancelOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by customer' } = req.body;
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id }).populate('restaurant');
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const cancellableStatuses = ['order_placed', 'restaurant_accepted', 'preparing'];
  if (!cancellableStatuses.includes(order.status)) {
    throw new AppError(
      'Orders already ready for pickup or out for delivery cannot be cancelled.',
      400,
      'CANNOT_CANCEL_ORDER'
    );
  }

  order.status = 'cancelled';
  order.cancellationReason = reason;
  order.cancelledBy = 'customer';
  if (order.paymentStatus === 'paid') {
    order.refundStatus = 'requested';
    order.refundAmount = order.pricing.total;
  }
  order.statusHistory.push({
    status: 'cancelled',
    note: reason,
    updatedBy: req.user._id,
  });
  await order.save();

  emitToOrder(order._id, 'order:status_updated', order);
  emitToRestaurant(order.restaurant._id, 'order:status_updated', order);
  emitToAdmins('order:status_updated', order);

  await sendNotification({
    userId: order.restaurant.owner,
    title: `Order ${order.orderNumber} Cancelled`,
    message: `Customer cancelled order ${order.orderNumber}: ${reason}`,
    type: 'order',
    relatedId: order._id,
  });

  res.json({ success: true, data: { order } });
});

exports.reorder = asyncHandler(async (req, res) => {
  const prevOrder = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!prevOrder) throw new AppError('Previous order not found.', 404, 'ORDER_NOT_FOUND');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  cart.items = [];
  cart.restaurant = prevOrder.restaurant;
  cart.couponCode = '';

  for (const item of prevOrder.items) {
    const food = await FoodItem.findById(item.foodItem);
    if (food && food.isAvailable) {
      cart.items.push({
        foodItem: food._id,
        name: food.name,
        image: food.image,
        isVeg: food.isVeg,
        unitPrice: item.unitPrice,
        selectedVariant: item.selectedVariant,
        selectedAddons: item.selectedAddons,
        quantity: item.quantity,
        itemTotal: item.unitPrice * item.quantity,
      });
    }
  }

  if (cart.items.length === 0) {
    throw new AppError('None of the items from this order are currently available.', 400, 'ITEMS_UNAVAILABLE');
  }

  const restaurant = await Restaurant.findById(prevOrder.restaurant);
  const { pricing } = await calculateOrderPricing({ items: cart.items, restaurant });
  cart.pricing = {
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    deliveryFee: pricing.deliveryFee,
    packagingFee: pricing.packagingFee,
    tax: pricing.tax,
    total: pricing.total,
  };
  await cart.save();

  const populated = await Cart.findById(cart._id).populate(
    'restaurant',
    'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
  );
  res.json({ success: true, data: { cart: populated } });
});

// Restaurant Partner Order Management
exports.getRestaurantOrders = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  if (!restaurants.length) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  const restaurantIds = restaurants.map((r) => r._id);
  const { status, restaurantId } = req.query;
  const filter = {
    restaurant: restaurantId && restaurantIds.some((id) => id.toString() === restaurantId)
      ? restaurantId
      : { $in: restaurantIds },
  };
  if (status) filter.status = status;

  const orders = await Order.find(filter)
    .populate('customer', 'name phone')
    .populate('restaurant', 'name slug')
    .populate({
      path: 'deliveryPartner',
      populate: { path: 'user', select: 'name phone' },
    })
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { orders } });
});

exports.updateRestaurantOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  const restaurants = await Restaurant.find({ owner: req.user._id });
  if (!restaurants.length) throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');

  const restaurantIds = restaurants.map((r) => r._id);
  const order = await Order.findOne({ _id: req.params.id, restaurant: { $in: restaurantIds } });
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const restaurant = restaurants.find((r) => r._id.toString() === order.restaurant.toString());

  const allowedTransitions = {
    order_placed: ['restaurant_accepted', 'rejected'],
    restaurant_accepted: ['preparing'],
    preparing: ['ready_for_pickup'],
  };

  if (!allowedTransitions[order.status]?.includes(status)) {
    throw new AppError(
      `Cannot transition order from "${order.status}" to "${status}".`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  order.status = status;
  if (status === 'rejected') {
    order.cancelledBy = 'restaurant';
    order.cancellationReason = note || 'Rejected by restaurant';
    if (order.paymentStatus === 'paid') {
      order.refundStatus = 'requested';
      order.refundAmount = order.pricing.total;
    }
  }
  order.statusHistory.push({
    status,
    note: note || `Updated to ${status.replace(/_/g, ' ')}`,
    updatedBy: req.user._id,
  });
  await order.save();

  const populated = await Order.findById(order._id)
    .populate('restaurant', 'name slug logo address phone')
    .populate('customer', 'name phone');

  emitToOrder(order._id, 'order:status_updated', populated);
  emitToUser(order.customer, 'order:status_updated', populated);
  emitToRestaurant(restaurant._id, 'order:status_updated', populated);
  emitToAdmins('order:status_updated', populated);

  if (status === 'ready_for_pickup') {
    emitToOnlineDelivery('delivery:available_order', populated);
  }

  const friendlyStatus = status.replace(/_/g, ' ');
  await sendNotification({
    userId: order.customer,
    title: `Order ${order.orderNumber} ${friendlyStatus}`,
    message: `${restaurant.name} updated your order to "${friendlyStatus}".`,
    type: 'order',
    relatedId: order._id,
  });

  res.json({ success: true, data: { order: populated } });
});

// Delivery Partner Order Management
exports.getAvailableDeliveries = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');
  if (partner.verificationStatus !== 'approved') {
    return res.json({ success: true, data: { availableOrders: [], activeOrders: [], partner } });
  }

  const [availableOrders, activeOrders] = await Promise.all([
    partner.isOnline
      ? Order.find({ status: 'ready_for_pickup', deliveryPartner: null })
          .populate('restaurant', 'name address phone logo')
          .populate('customer', 'name phone')
          .sort({ createdAt: -1 })
      : [],
    Order.find({
      deliveryPartner: partner._id,
      status: { $in: ['delivery_partner_assigned', 'picked_up', 'out_for_delivery'] },
    })
      .populate('restaurant', 'name address phone logo')
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 }),
  ]);

  res.json({ success: true, data: { availableOrders, activeOrders, partner } });
});

exports.acceptDelivery = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner || partner.verificationStatus !== 'approved') {
    throw new AppError('Only verified delivery partners can accept orders.', 403, 'NOT_VERIFIED');
  }

  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: 'ready_for_pickup', deliveryPartner: null },
    {
      $set: {
        deliveryPartner: partner._id,
        status: 'delivery_partner_assigned',
        riderLocation: {
          lat: partner.currentLocation?.lat || 12.9352,
          lng: partner.currentLocation?.lng || 77.6245,
          updatedAt: new Date(),
        },
      },
      $push: {
        statusHistory: {
          status: 'delivery_partner_assigned',
          note: `${req.user.name} assigned for delivery`,
          updatedBy: req.user._id,
        },
      },
    },
    { new: true }
  )
    .populate('restaurant', 'name address phone logo owner')
    .populate('customer', 'name phone')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  if (!order) {
    throw new AppError('Order was already claimed by another partner.', 409, 'ORDER_ALREADY_CLAIMED');
  }

  partner.currentOrder = order._id;
  partner.isAvailable = false;
  await partner.save();

  emitToOrder(order._id, 'order:status_updated', order);
  emitToUser(order.customer._id, 'order:status_updated', order);
  emitToRestaurant(order.restaurant._id, 'order:status_updated', order);
  emitToOnlineDelivery('delivery:order_claimed', { orderId: order._id });

  await sendNotification({
    userId: order.customer._id,
    title: `Delivery Partner Assigned`,
    message: `${req.user.name} is heading to ${order.restaurant.name} to pick up your order.`,
    type: 'delivery',
    relatedId: order._id,
  });

  res.json({ success: true, data: { order } });
});

exports.updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status, lat, lng } = req.body;
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');

  const order = await Order.findOne({ _id: req.params.id, deliveryPartner: partner._id }).populate('restaurant');
  if (!order) throw new AppError('Assigned order not found.', 404, 'ORDER_NOT_FOUND');

  const transitions = {
    delivery_partner_assigned: ['picked_up'],
    picked_up: ['out_for_delivery', 'delivered'],
    out_for_delivery: ['delivered'],
  };

  if (!transitions[order.status]?.includes(status)) {
    throw new AppError(`Cannot transition from "${order.status}" to "${status}".`, 400, 'INVALID_TRANSITION');
  }

  order.status = status;
  if (typeof lat === 'number' && typeof lng === 'number') {
    order.riderLocation = { lat, lng, updatedAt: new Date() };
    partner.currentLocation = { lat, lng, updatedAt: new Date() };
  }

  order.statusHistory.push({
    status,
    note: `Delivery updated to ${status.replace(/_/g, ' ')}`,
    updatedBy: req.user._id,
  });

  if (status === 'delivered') {
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      await Payment.findOneAndUpdate({ order: order._id }, { status: 'captured' });
    }
    partner.currentOrder = null;
    partner.isAvailable = true;
    partner.totalDeliveries += 1;
    partner.totalEarnings += order.pricing.deliveryEarnings || 35;

    await Restaurant.findByIdAndUpdate(order.restaurant._id, {
      $inc: {
        totalOrders: 1,
        totalRevenue: order.pricing.restaurantEarnings || order.pricing.total,
      },
    });
  }

  await order.save();
  await partner.save();

  const populated = await Order.findById(order._id)
    .populate('restaurant', 'name address phone logo')
    .populate('customer', 'name phone')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  emitToOrder(order._id, 'order:status_updated', populated);
  emitToUser(order.customer._id, 'order:status_updated', populated);
  emitToRestaurant(order.restaurant._id, 'order:status_updated', populated);
  emitToAdmins('order:status_updated', populated);

  await sendNotification({
    userId: order.customer._id,
    title: `Order ${order.orderNumber} ${status.replace(/_/g, ' ')}`,
    message:
      status === 'delivered'
        ? `Your Cravely order from ${order.restaurant.name} has been delivered. Enjoy your meal!`
        : `Your delivery partner updated order status to ${status.replace(/_/g, ' ')}.`,
    type: 'delivery',
    relatedId: order._id,
  });

  res.json({ success: true, data: { order: populated, partner } });
});
