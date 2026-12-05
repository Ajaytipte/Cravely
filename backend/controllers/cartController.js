const Cart = require('../models/Cart');
const FoodItem = require('../models/FoodItem');
const Restaurant = require('../models/Restaurant');
const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderPricing } = require('../services/pricingService');

async function recalculateAndSaveCart(cart) {
  if (!cart.items || cart.items.length === 0) {
    cart.restaurant = null;
    cart.couponCode = '';
    cart.pricing = { subtotal: 0, discount: 0, deliveryFee: 0, packagingFee: 0, tax: 0, total: 0 };
    await cart.save();
    return cart;
  }

  const restaurant = await Restaurant.findById(cart.restaurant);
  const { pricing, appliedCoupon } = await calculateOrderPricing({
    items: cart.items,
    restaurant,
    couponCode: cart.couponCode,
  });

  if (cart.couponCode && !appliedCoupon) {
    cart.couponCode = '';
  }

  cart.pricing = {
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    deliveryFee: pricing.deliveryFee,
    packagingFee: pricing.packagingFee,
    tax: pricing.tax,
    total: pricing.total,
  };
  await cart.save();
  return cart;
}

exports.getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id }).populate(
    'restaurant',
    'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
  );

  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  } else if (cart.items.length > 0) {
    await recalculateAndSaveCart(cart);
    cart = await Cart.findById(cart._id).populate(
      'restaurant',
      'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
    );
  }

  res.json({ success: true, data: { cart } });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { foodItemId, quantity = 1, variantName = '', addonNames = [], replaceCart = false } = req.body;

  const foodItem = await FoodItem.findById(foodItemId).populate('restaurant');
  if (!foodItem || !foodItem.restaurant) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }
  if (!foodItem.isAvailable) {
    throw new AppError('This dish is currently unavailable.', 400, 'ITEM_UNAVAILABLE');
  }
  if (foodItem.restaurant.approvalStatus !== 'approved' || !foodItem.restaurant.isOpen) {
    throw new AppError('This restaurant is currently closed or unavailable.', 400, 'RESTAURANT_CLOSED');
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  if (
    cart.restaurant &&
    cart.items.length > 0 &&
    cart.restaurant.toString() !== foodItem.restaurant._id.toString()
  ) {
    if (!replaceCart) {
      throw new AppError(
        'Your cart contains dishes from another restaurant. Clear cart to add items from this restaurant.',
        409,
        'CART_RESTAURANT_CONFLICT'
      );
    }
    cart.items = [];
    cart.couponCode = '';
  }

  cart.restaurant = foodItem.restaurant._id;

  // Authoritative server-side price resolution
  let basePrice = foodItem.discountPrice && foodItem.discountPrice > 0 ? foodItem.discountPrice : foodItem.price;
  let selectedVariant = null;
  if (variantName && foodItem.variants?.length > 0) {
    const foundVar = foodItem.variants.find((v) => v.name === variantName);
    if (foundVar) {
      selectedVariant = { name: foundVar.name, price: foundVar.price };
      basePrice = foundVar.price;
    }
  }

  const selectedAddons = [];
  let addonsPrice = 0;
  if (Array.isArray(addonNames) && addonNames.length > 0 && foodItem.addons?.length > 0) {
    for (const aName of addonNames) {
      const foundAddon = foodItem.addons.find((a) => a.name === aName);
      if (foundAddon) {
        selectedAddons.push({ name: foundAddon.name, price: foundAddon.price });
        addonsPrice += foundAddon.price;
      }
    }
  }

  const unitPrice = basePrice + addonsPrice;
  const qty = Math.max(1, Math.min(20, Number(quantity)));
  const addonKey = selectedAddons.map((a) => a.name).sort().join('|');
  const varKey = selectedVariant?.name || '';

  const existingItem = cart.items.find((i) => {
    const iAddonKey = (i.selectedAddons || []).map((a) => a.name).sort().join('|');
    const iVarKey = i.selectedVariant?.name || '';
    return i.foodItem.toString() === foodItem._id.toString() && iVarKey === varKey && iAddonKey === addonKey;
  });

  if (existingItem) {
    existingItem.quantity += qty;
    existingItem.unitPrice = unitPrice;
    existingItem.itemTotal = existingItem.quantity * unitPrice;
  } else {
    cart.items.push({
      foodItem: foodItem._id,
      name: foodItem.name,
      image: foodItem.image,
      isVeg: foodItem.isVeg,
      unitPrice,
      selectedVariant: selectedVariant || undefined,
      selectedAddons,
      quantity: qty,
      itemTotal: qty * unitPrice,
    });
  }

  await recalculateAndSaveCart(cart);
  const populated = await Cart.findById(cart._id).populate(
    'restaurant',
    'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
  );

  res.json({ success: true, data: { cart: populated } });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404, 'CART_NOT_FOUND');

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');

  const qty = Number(quantity);
  if (qty <= 0) {
    cart.items.pull(req.params.itemId);
  } else {
    item.quantity = Math.min(20, qty);
    item.itemTotal = item.quantity * item.unitPrice;
  }

  await recalculateAndSaveCart(cart);
  const populated = await Cart.findById(cart._id).populate(
    'restaurant',
    'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
  );

  res.json({ success: true, data: { cart: populated } });
});

exports.applyCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new AppError('Your cart is empty.', 400, 'EMPTY_CART');
  }

  if (!code) {
    cart.couponCode = '';
    await recalculateAndSaveCart(cart);
    const populated = await Cart.findById(cart._id).populate(
      'restaurant',
      'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
    );
    return res.json({ success: true, data: { cart: populated } });
  }

  const normalized = code.trim().toUpperCase();
  const now = new Date();
  const coupon = await Coupon.findOne({
    code: normalized,
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
  });

  if (!coupon) {
    throw new AppError('Invalid or expired coupon code.', 400, 'INVALID_COUPON');
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its usage limit.', 400, 'COUPON_EXHAUSTED');
  }
  if (coupon.restaurant && coupon.restaurant.toString() !== cart.restaurant.toString()) {
    throw new AppError('This coupon is only valid for a different restaurant.', 400, 'COUPON_WRONG_RESTAURANT');
  }

  const subtotal = cart.items.reduce((sum, i) => sum + i.itemTotal, 0);
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order of ₹${coupon.minOrderAmount} required to apply ${normalized}.`,
      400,
      'COUPON_MIN_ORDER'
    );
  }

  cart.couponCode = normalized;
  await recalculateAndSaveCart(cart);
  const populated = await Cart.findById(cart._id).populate(
    'restaurant',
    'name slug logo deliveryTimeMinutes deliveryFee minOrderAmount address'
  );

  res.json({ success: true, message: `Coupon ${normalized} applied!`, data: { cart: populated } });
});

exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    cart.restaurant = null;
    cart.couponCode = '';
    cart.pricing = { subtotal: 0, discount: 0, deliveryFee: 0, packagingFee: 0, tax: 0, total: 0 };
    await cart.save();
  }
  res.json({ success: true, data: { cart } });
});
