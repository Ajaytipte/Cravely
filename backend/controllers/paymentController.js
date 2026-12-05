const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { emitToOrder, emitToRestaurant } = require('../services/socketService');

const hasRazorpayKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const razorpayClient = hasRazorpayKeys
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

const TEST_SIGNING_SECRET = process.env.RAZORPAY_KEY_SECRET || 'cravely_razorpay_test_secret';

exports.createRazorpayOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ _id: orderId, customer: req.user._id });
  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  const amountPaise = Math.round(order.pricing.total * 100);
  let rzpOrder;
  let mode = 'live_test_keys';

  if (razorpayClient) {
    rzpOrder = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: { cravelyOrderId: order._id.toString() },
    });
  } else {
    mode = 'simulated_test_mode';
    rzpOrder = {
      id: `order_crv_${Date.now()}`,
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      status: 'created',
    };
  }

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      razorpayOrderId: rzpOrder.id,
      amount: order.pricing.total,
      method: 'razorpay',
      status: 'created',
    },
    { upsert: true, new: true }
  );

  res.json({
    success: true,
    data: {
      mode,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_cravely_demo',
      razorpayOrder: rzpOrder,
      orderNumber: order.orderNumber,
    },
  });
});

exports.verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, simulateTestSuccess } = req.body;
  const order = await Order.findOne({ _id: orderId, customer: req.user._id });
  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  let verified = false;

  if (!hasRazorpayKeys && simulateTestSuccess && razorpay_order_id) {
    // Allow simulated Razorpay test checkout when real test API keys are not configured
    verified = true;
  } else if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
    const expectedSig = crypto
      .createHmac('sha256', TEST_SIGNING_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    verified = expectedSig === razorpay_signature;
  }

  if (!verified) {
    await Payment.findOneAndUpdate({ order: order._id }, { status: 'failed' });
    order.paymentStatus = 'failed';
    await order.save();
    throw new AppError('Payment signature verification failed.', 400, 'PAYMENT_VERIFICATION_FAILED');
  }

  const finalPaymentId = razorpay_payment_id || `pay_crv_${Date.now()}`;
  const finalSignature =
    razorpay_signature ||
    crypto
      .createHmac('sha256', TEST_SIGNING_SECRET)
      .update(`${razorpay_order_id}|${finalPaymentId}`)
      .digest('hex');

  const payment = await Payment.findOneAndUpdate(
    { order: order._id },
    {
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: finalPaymentId,
      razorpaySignature: finalSignature,
      status: 'captured',
    },
    { new: true }
  );

  order.paymentStatus = 'paid';
  await order.save();

  emitToOrder(order._id, 'order:payment_updated', { orderId: order._id, paymentStatus: 'paid' });
  emitToRestaurant(order.restaurant, 'order:payment_updated', { orderId: order._id, paymentStatus: 'paid' });

  res.json({ success: true, data: { order, payment } });
});
