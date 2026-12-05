const express = require('express');
const { body } = require('express-validator');
const cartController = require('../controllers/cartController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

router.get('/', cartController.getCart);
router.post(
  '/items',
  [body('foodItemId').notEmpty().withMessage('foodItemId is required'), validate],
  cartController.addToCart
);
router.patch('/items/:itemId', cartController.updateCartItem);
router.post('/coupon', cartController.applyCoupon);
router.delete('/', cartController.clearCart);

module.exports = router;
