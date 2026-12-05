const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'order_placed',
  'restaurant_accepted',
  'preparing',
  'ready_for_pickup',
  'delivery_partner_assigned',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'rejected',
];

const orderItemSchema = new mongoose.Schema(
  {
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem' },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    unitPrice: { type: Number, required: true },
    selectedVariant: {
      name: { type: String },
      price: { type: Number },
    },
    selectedAddons: [
      {
        name: { type: String },
        price: { type: Number },
      },
    ],
    quantity: { type: Number, required: true, min: 1 },
    itemTotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeliveryPartner',
      default: null,
      index: true,
    },
    items: [orderItemSchema],
    deliveryAddress: {
      label: String,
      recipientName: String,
      line1: { type: String, required: true },
      line2: String,
      landmark: String,
      city: { type: String, required: true },
      pincode: String,
      contactPhone: String,
      lat: { type: Number, default: 12.9352 },
      lng: { type: Number, default: 77.6245 },
    },
    deliveryInstructions: { type: String, default: '' },
    contactPhone: { type: String, required: true },
    pricing: {
      subtotal: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      deliveryFee: { type: Number, default: 0 },
      packagingFee: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      platformCommission: { type: Number, default: 0 },
      restaurantEarnings: { type: Number, default: 0 },
      deliveryEarnings: { type: Number, default: 35 },
      total: { type: Number, required: true },
    },
    couponCode: { type: String, default: '' },
    paymentMethod: {
      type: String,
      enum: ['cod', 'razorpay'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    paymentRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'order_placed',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        timestamp: { type: Date, default: Date.now },
        note: { type: String, default: '' },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    cancellationReason: { type: String, default: '' },
    cancelledBy: {
      type: String,
      enum: ['customer', 'restaurant', 'admin', 'system', ''],
      default: '',
    },
    refundStatus: {
      type: String,
      enum: ['none', 'requested', 'processing', 'completed', 'rejected'],
      default: 'none',
    },
    refundAmount: { type: Number, default: 0 },
    estimatedDeliveryAt: { type: Date },
    deliveredAt: { type: Date },
    isRated: { type: Boolean, default: false },
    riderLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
    },
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, status: 1, createdAt: -1 });
orderSchema.index({ deliveryPartner: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
