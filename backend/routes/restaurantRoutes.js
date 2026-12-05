const express = require('express');
const restaurantController = require('../controllers/restaurantController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

// Public discovery routes
router.get('/home', optionalAuth, restaurantController.getHomeData);
router.get('/', restaurantController.listRestaurants);

// Partner routes (must come before /:idOrSlug)
router.get('/partner/me', protect, authorize('restaurant_owner', 'admin'), restaurantController.getMyRestaurant);
router.put(
  '/partner/me',
  protect,
  authorize('restaurant_owner', 'admin'),
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  restaurantController.createOrUpdateMyRestaurant
);
router.patch(
  '/partner/toggle-open',
  protect,
  authorize('restaurant_owner', 'admin'),
  restaurantController.toggleOpenStatus
);
router.get(
  '/partner/analytics',
  protect,
  authorize('restaurant_owner', 'admin'),
  restaurantController.getRestaurantAnalytics
);

router.get('/:idOrSlug', restaurantController.getRestaurantDetails);

module.exports = router;
