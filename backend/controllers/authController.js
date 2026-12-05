const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const DeliveryPartner = require('../models/DeliveryPartner');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { resolveUploadedUrl } = require('../middleware/upload');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function hashValue(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.otpHash;
  delete obj.otpExpiresAt;
  delete obj.resetTokenHash;
  delete obj.resetTokenExpiresAt;
  return obj;
}

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'customer', restaurantDetails, deliveryDetails } = req.body;

  if (!email && !phone) {
    throw new AppError('Please provide an email address or phone number.', 400, 'MISSING_IDENTIFIER');
  }

  const allowedRoles = ['customer', 'restaurant_owner', 'delivery_partner'];
  const assignedRole = allowedRoles.includes(role) ? role : 'customer';

  const existingQuery = [];
  if (email) existingQuery.push({ email: email.toLowerCase() });
  if (phone) existingQuery.push({ phone });
  if (existingQuery.length > 0) {
    const existing = await User.findOne({ $or: existingQuery });
    if (existing) {
      throw new AppError('An account with this email or phone already exists.', 409, 'USER_EXISTS');
    }
  }

  const user = await User.create({
    name,
    email: email ? email.toLowerCase() : undefined,
    phone: phone || undefined,
    password,
    role: assignedRole,
    isVerified: true,
  });

  let restaurant = null;
  let deliveryPartner = null;

  if (assignedRole === 'restaurant_owner' && restaurantDetails?.name) {
    const slugBase = restaurantDetails.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    restaurant = await Restaurant.create({
      owner: user._id,
      name: restaurantDetails.name,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      description: restaurantDetails.description || '',
      cuisines: restaurantDetails.cuisines || ['North Indian'],
      address: {
        line1: restaurantDetails.addressLine1 || '100 Feet Road',
        area: restaurantDetails.area || 'Indiranagar',
        city: restaurantDetails.city || 'Bengaluru',
        pincode: restaurantDetails.pincode || '560038',
      },
      phone: restaurantDetails.phone || phone || '9999999999',
      email: email || '',
      fssaiLicense: restaurantDetails.fssaiLicense || '',
      isPureVeg: Boolean(restaurantDetails.isPureVeg),
      approvalStatus: 'pending',
    });
  }

  if (assignedRole === 'delivery_partner' && deliveryDetails) {
    deliveryPartner = await DeliveryPartner.create({
      user: user._id,
      vehicleType: deliveryDetails.vehicleType || 'scooter',
      vehicleNumber: deliveryDetails.vehicleNumber || 'KA01CR0001',
      licenseNumber: deliveryDetails.licenseNumber || 'DL-PENDING',
      city: deliveryDetails.city || 'Bengaluru',
      zone: deliveryDetails.zone || 'Koramangala',
      verificationStatus: 'pending',
    });
  }

  const token = signToken(user);
  res.status(201).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
      restaurant,
      deliveryPartner,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { identifier, email, phone, password } = req.body;
  const loginId = (identifier || email || phone || '').trim();

  if (!loginId || !password) {
    throw new AppError('Email/phone and password are required.', 400, 'MISSING_CREDENTIALS');
  }

  const user = await User.findOne({
    $or: [{ email: loginId.toLowerCase() }, { phone: loginId }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid credentials. Please check and try again.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isBlocked) {
    throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_BLOCKED');
  }

  const token = signToken(user);
  res.json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

exports.requestOtp = asyncHandler(async (req, res) => {
  const { identifier } = req.body;
  if (!identifier) {
    throw new AppError('Email or phone is required.', 400, 'MISSING_IDENTIFIER');
  }

  let user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
  });

  if (!user) {
    const isEmail = identifier.includes('@');
    user = await User.create({
      name: isEmail ? identifier.split('@')[0] : `Cravely User ${identifier.slice(-4)}`,
      ...(isEmail ? { email: identifier.toLowerCase() } : { phone: identifier }),
      role: 'customer',
      isVerified: false,
    });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.otpHash = hashValue(otp);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'OTP sent successfully.',
    data: {
      expiresInMinutes: 10,
      // Exposed only in non-production for easy testing without an SMS gateway
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    },
  });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const { identifier, otp } = req.body;
  if (!identifier || !otp) {
    throw new AppError('Identifier and OTP are required.', 400, 'MISSING_OTP');
  }

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
  }).select('+otpHash +otpExpiresAt');

  if (!user || !user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new AppError('OTP has expired or is invalid.', 400, 'INVALID_OTP');
  }

  if (hashValue(otp) !== user.otpHash) {
    throw new AppError('Incorrect OTP code.', 400, 'INVALID_OTP');
  }

  user.isVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  res.json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new AppError('Email is required.', 400, 'MISSING_EMAIL');
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Avoid user enumeration
    return res.json({ success: true, message: 'If an account exists, reset instructions have been sent.' });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  user.resetTokenHash = hashValue(rawToken);
  user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Password reset token generated.',
    data: {
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
    },
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password || password.length < 6) {
    throw new AppError('Valid reset token and password (min 6 chars) are required.', 400, 'INVALID_RESET');
  }

  const user = await User.findOne({
    resetTokenHash: hashValue(token),
    resetTokenExpiresAt: { $gt: new Date() },
  }).select('+resetTokenHash +resetTokenExpiresAt');

  if (!user) {
    throw new AppError('Reset token is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
  }

  user.password = password;
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully. You can now sign in.' });
});

exports.googleLogin = asyncHandler(async (req, res) => {
  const { email, name, googleId, avatar } = req.body;
  if (!email) {
    throw new AppError('Google account email is required.', 400, 'MISSING_GOOGLE_EMAIL');
  }

  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      googleId: googleId || `google-${Date.now()}`,
      avatar: avatar || '',
      role: 'customer',
      isVerified: true,
    });
  } else if (!user.googleId && googleId) {
    user.googleId = googleId;
    if (avatar && !user.avatar) user.avatar = avatar;
    await user.save({ validateBeforeSave: false });
  }

  if (user.isBlocked) {
    throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_BLOCKED');
  }

  const token = signToken(user);
  res.json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('wishlistRestaurants', 'name slug logo coverImage rating deliveryTimeMinutes cuisines avgCostForTwo isPureVeg')
    .populate('wishlistFoods', 'name price discountPrice image isVeg restaurant');
  res.json({ success: true, data: { user: sanitizeUser(user) } });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, selectedLocation } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (selectedLocation) user.selectedLocation = selectedLocation;

  if (req.file) {
    user.avatar = await resolveUploadedUrl(req.file, 'cravely/avatars');
  }

  await user.save();
  res.json({ success: true, data: { user: sanitizeUser(user) } });
});

exports.toggleWishlist = asyncHandler(async (req, res) => {
  const { type, itemId } = req.body;
  const user = await User.findById(req.user._id);

  if (type === 'restaurant') {
    const idx = user.wishlistRestaurants.findIndex((id) => id.toString() === itemId);
    if (idx >= 0) user.wishlistRestaurants.splice(idx, 1);
    else user.wishlistRestaurants.push(itemId);
  } else if (type === 'food') {
    const idx = user.wishlistFoods.findIndex((id) => id.toString() === itemId);
    if (idx >= 0) user.wishlistFoods.splice(idx, 1);
    else user.wishlistFoods.push(itemId);
  } else {
    throw new AppError('Wishlist type must be "restaurant" or "food".', 400, 'INVALID_WISHLIST_TYPE');
  }

  await user.save();
  res.json({
    success: true,
    data: {
      wishlistRestaurants: user.wishlistRestaurants,
      wishlistFoods: user.wishlistFoods,
    },
  });
});
