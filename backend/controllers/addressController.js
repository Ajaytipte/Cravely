const Address = require('../models/Address');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, data: { addresses } });
});

exports.createAddress = asyncHandler(async (req, res) => {
  const { label, recipientName, line1, line2, landmark, city, state, pincode, contactPhone, lat, lng, isDefault } = req.body;

  if (isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  const count = await Address.countDocuments({ user: req.user._id });
  const address = await Address.create({
    user: req.user._id,
    label: label || 'Home',
    recipientName: recipientName || req.user.name,
    line1,
    line2,
    landmark,
    city,
    state,
    pincode,
    contactPhone: contactPhone || req.user.phone || '9999999999',
    lat: lat || 12.9352,
    lng: lng || 77.6245,
    isDefault: Boolean(isDefault || count === 0),
  });

  res.status(201).json({ success: true, data: { address } });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    throw new AppError('Address not found.', 404, 'ADDRESS_NOT_FOUND');
  }

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  Object.assign(address, req.body);
  await address.save();
  res.json({ success: true, data: { address } });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) {
    throw new AppError('Address not found.', 404, 'ADDRESS_NOT_FOUND');
  }
  res.json({ success: true, message: 'Address removed.' });
});
