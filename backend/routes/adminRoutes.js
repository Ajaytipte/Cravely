const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/analytics', adminController.getOverviewAnalytics);

router.get('/customers', adminController.getCustomers);
router.patch('/customers/:id/toggle-block', adminController.toggleCustomerBlock);

router.get('/restaurants', adminController.getAllRestaurants);
router.patch('/restaurants/:id', adminController.updateRestaurantApproval);

router.get('/delivery-partners', adminController.getAllDeliveryPartners);
router.patch('/delivery-partners/:id', adminController.updateDeliveryPartnerVerification);

router.get('/orders', adminController.getAllOrders);
router.patch('/orders/:id/refund', adminController.processOrderRefund);

router.get('/categories', adminController.getAllCategories);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

router.get('/coupons', adminController.getAllCoupons);
router.post('/coupons', adminController.createCoupon);
router.put('/coupons/:id', adminController.updateCoupon);
router.delete('/coupons/:id', adminController.deleteCoupon);

router.get('/tickets', adminController.getAllTickets);
router.patch('/tickets/:id', adminController.updateTicket);

router.get('/settings', adminController.getPlatformSettings);
router.put('/settings', adminController.updatePlatformSettings);

module.exports = router;
