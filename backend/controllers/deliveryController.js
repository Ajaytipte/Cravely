const DeliveryPartner = require('../models/DeliveryPartner');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { resolveUploadedUrl } = require('../middleware/upload');

exports.getMyProfile = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id }).populate('user', 'name email phone avatar');
  if (!partner) {
    throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');
  }
  res.json({ success: true, data: { partner } });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  let partner = await DeliveryPartner.findOne({ user: req.user._id });
  const payload = { ...req.body };
  if (typeof payload.bankDetails === 'string') {
    try { payload.bankDetails = JSON.parse(payload.bankDetails); } catch (_) {}
  }

  const documents = partner?.documents ? { ...partner.documents.toObject?.() || partner.documents } : {};
  if (req.files?.aadhar?.[0]) {
    documents.aadharUrl = await resolveUploadedUrl(req.files.aadhar[0], 'cravely/delivery-docs');
  }
  if (req.files?.license?.[0]) {
    documents.licenseUrl = await resolveUploadedUrl(req.files.license[0], 'cravely/delivery-docs');
  }
  if (req.files?.rc?.[0]) {
    documents.rcUrl = await resolveUploadedUrl(req.files.rc[0], 'cravely/delivery-docs');
  }

  if (!partner) {
    partner = await DeliveryPartner.create({
      user: req.user._id,
      vehicleType: payload.vehicleType || 'scooter',
      vehicleNumber: payload.vehicleNumber || 'KA01CR0001',
      licenseNumber: payload.licenseNumber || 'DL-PENDING',
      city: payload.city || 'Bengaluru',
      zone: payload.zone || 'Koramangala',
      bankDetails: payload.bankDetails || {},
      documents,
      verificationStatus: 'pending',
    });
  } else {
    delete payload.verificationStatus;
    delete payload.totalEarnings;
    delete payload.totalDeliveries;
    Object.assign(partner, payload, { documents });
    await partner.save();
  }

  const populated = await DeliveryPartner.findById(partner._id).populate('user', 'name email phone avatar');
  res.json({ success: true, data: { partner: populated } });
});

exports.toggleOnline = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');
  if (partner.verificationStatus !== 'approved') {
    throw new AppError('Your account is awaiting admin verification before going online.', 403, 'NOT_VERIFIED');
  }

  partner.isOnline = typeof req.body.isOnline === 'boolean' ? req.body.isOnline : !partner.isOnline;
  await partner.save();
  res.json({ success: true, data: { partner } });
});

exports.updateLocation = asyncHandler(async (req, res) => {
  const { lat, lng } = req.body;
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');

  partner.currentLocation = { lat: Number(lat), lng: Number(lng), updatedAt: new Date() };
  await partner.save();

  if (partner.currentOrder) {
    await Order.findByIdAndUpdate(partner.currentOrder, {
      riderLocation: { lat: Number(lat), lng: Number(lng), updatedAt: new Date() },
    });
  }

  res.json({ success: true, data: { currentLocation: partner.currentLocation } });
});

exports.getDeliveryHistoryAndEarnings = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');

  const deliveredOrders = await Order.find({
    deliveryPartner: partner._id,
    status: 'delivered',
  })
    .populate('restaurant', 'name address')
    .populate('customer', 'name')
    .sort({ deliveredAt: -1 });

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let dailyEarnings = 0;
  let monthlyEarnings = 0;
  for (const ord of deliveredOrders) {
    const pay = ord.pricing?.deliveryEarnings || 35;
    const dt = ord.deliveredAt || ord.updatedAt;
    if (dt >= startOfDay) dailyEarnings += pay;
    if (dt >= startOfMonth) monthlyEarnings += pay;
  }

  res.json({
    success: true,
    data: {
      summary: {
        dailyEarnings,
        monthlyEarnings,
        totalEarnings: partner.totalEarnings,
        totalDeliveries: partner.totalDeliveries,
        rating: partner.rating,
      },
      history: deliveredOrders,
    },
  });
});
