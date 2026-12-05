const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

let io = null;

function initSocket(httpServer, allowedOrigins) {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
      } catch (_) {
        // Allow anonymous tracking sockets if needed
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    if (socket.userRole === 'admin') {
      socket.join('admins');
    }

    socket.on('join:restaurant', (restaurantId) => {
      if (restaurantId) socket.join(`restaurant:${restaurantId}`);
    });

    socket.on('join:order', (orderId) => {
      if (orderId) socket.join(`order:${orderId}`);
    });

    socket.on('leave:order', (orderId) => {
      if (orderId) socket.leave(`order:${orderId}`);
    });

    socket.on('join:delivery', (partnerId) => {
      if (partnerId) {
        socket.join(`delivery:${partnerId}`);
        socket.join('delivery:online');
      }
    });

    socket.on('delivery:location', (payload) => {
      if (payload?.orderId && typeof payload.lat === 'number' && typeof payload.lng === 'number') {
        io.to(`order:${payload.orderId}`).emit('order:rider_location', {
          orderId: payload.orderId,
          lat: payload.lat,
          lng: payload.lng,
          updatedAt: new Date().toISOString(),
        });
      }
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.IO initialized');
  return io;
}

function getIO() {
  return io;
}

function emitToUser(userId, event, data) {
  if (io && userId) io.to(`user:${userId.toString()}`).emit(event, data);
}

function emitToRestaurant(restaurantId, event, data) {
  if (io && restaurantId) io.to(`restaurant:${restaurantId.toString()}`).emit(event, data);
}

function emitToOrder(orderId, event, data) {
  if (io && orderId) io.to(`order:${orderId.toString()}`).emit(event, data);
}

function emitToDeliveryPartner(partnerId, event, data) {
  if (io && partnerId) io.to(`delivery:${partnerId.toString()}`).emit(event, data);
}

function emitToOnlineDelivery(event, data) {
  if (io) io.to('delivery:online').emit(event, data);
}

function emitToAdmins(event, data) {
  if (io) io.to('admins').emit(event, data);
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRestaurant,
  emitToOrder,
  emitToDeliveryPartner,
  emitToOnlineDelivery,
  emitToAdmins,
};
