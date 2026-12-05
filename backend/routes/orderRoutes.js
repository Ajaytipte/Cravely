const express = require('express');
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// Customer routes
router.post('/', orderController.placeOrder);
router.get('/my', orderController.getCustomerOrders);
router.post('/:id/cancel', orderController.cancelOrder);
router.post('/:id/reorder', orderController.reorder);

// Restaurant Partner routes
router.get(
  '/partner/list',
  authorize('restaurant_owner', 'admin'),
  orderController.getRestaurantOrders
);
router.patch(
  '/partner/:id/status',
  authorize('restaurant_owner', 'admin'),
  orderController.updateRestaurantOrderStatus
);

// Delivery Partner routes
router.get(
  '/delivery/pool',
  authorize('delivery_partner', 'admin'),
  orderController.getAvailableDeliveries
);
router.post(
  '/delivery/:id/accept',
  authorize('delivery_partner', 'admin'),
  orderController.acceptDelivery
);
router.patch(
  '/delivery/:id/status',
  authorize('delivery_partner', 'admin'),
  orderController.updateDeliveryStatus
);

router.get('/:id', orderController.getOrderById);

module.exports = router;
