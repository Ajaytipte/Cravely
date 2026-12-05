const Notification = require('../models/Notification');
const { emitToUser } = require('./socketService');

async function sendNotification({ userId, title, message, type = 'order', relatedId = '' }) {
  if (!userId) return null;
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    relatedId: relatedId ? relatedId.toString() : '',
  });
  emitToUser(userId, 'notification:new', notification);
  return notification;
}

module.exports = { sendNotification };
