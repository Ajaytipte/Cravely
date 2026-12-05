const SupportTicket = require('../models/SupportTicket');
const asyncHandler = require('../utils/asyncHandler');

exports.createTicket = asyncHandler(async (req, res) => {
  const { orderId, subject, category, message } = req.body;
  const ticket = await SupportTicket.create({
    user: req.user._id,
    order: orderId || null,
    subject,
    category: category || 'order_issue',
    message,
  });
  res.status(201).json({ success: true, data: { ticket } });
});

exports.getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({ user: req.user._id })
    .populate('order', 'orderNumber status pricing.total')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { tickets } });
});
