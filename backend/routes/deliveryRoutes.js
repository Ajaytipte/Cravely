const express = require('express');
const deliveryController = require('../controllers/deliveryController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();
router.use(protect, authorize('delivery_partner', 'admin'));

router.get('/me', deliveryController.getMyProfile);
router.put(
  '/me',
  upload.fields([
    { name: 'aadhar', maxCount: 1 },
    { name: 'license', maxCount: 1 },
    { name: 'rc', maxCount: 1 },
  ]),
  deliveryController.updateMyProfile
);
router.patch('/toggle-online', deliveryController.toggleOnline);
router.patch('/location', deliveryController.updateLocation);
router.get('/earnings', deliveryController.getDeliveryHistoryAndEarnings);

module.exports = router;
