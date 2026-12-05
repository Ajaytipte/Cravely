const express = require('express');
const { body } = require('express-validator');
const foodController = require('../controllers/foodController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/categories', foodController.getCategories);
router.get('/search', foodController.searchFoodItems);

// Partner Menu Management
router.get('/partner/menu', protect, authorize('restaurant_owner', 'admin'), foodController.getMyMenu);
router.post(
  '/partner',
  protect,
  authorize('restaurant_owner', 'admin'),
  upload.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Dish name is required'),
    body('price').isFloat({ min: 1 }).withMessage('Valid price is required'),
    validate,
  ],
  foodController.createFoodItem
);
router.put(
  '/partner/:id',
  protect,
  authorize('restaurant_owner', 'admin'),
  upload.single('image'),
  foodController.updateFoodItem
);
router.delete(
  '/partner/:id',
  protect,
  authorize('restaurant_owner', 'admin'),
  foodController.deleteFoodItem
);

module.exports = router;
