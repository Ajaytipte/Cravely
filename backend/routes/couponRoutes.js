const express = require('express');
const couponController = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', couponController.getActiveCoupons);

router.get('/partner/me', protect, authorize('restaurant_owner', 'admin'), couponController.getPartnerCoupons);
router.post('/partner/me', protect, authorize('restaurant_owner', 'admin'), couponController.createPartnerCoupon);
router.patch('/partner/:id/toggle', protect, authorize('restaurant_owner', 'admin'), couponController.togglePartnerCoupon);

module.exports = router;
