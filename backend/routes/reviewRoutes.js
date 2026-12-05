const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/restaurant/:restaurantId', reviewController.getRestaurantReviews);
router.post(
  '/',
  protect,
  [
    body('orderId').notEmpty().withMessage('orderId is required'),
    body('restaurantRating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    validate,
  ],
  reviewController.createReview
);

module.exports = router;
