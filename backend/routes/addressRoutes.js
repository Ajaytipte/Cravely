const express = require('express');
const { body } = require('express-validator');
const addressController = require('../controllers/addressController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

router.get('/', addressController.getAddresses);
router.post(
  '/',
  [
    body('line1').trim().notEmpty().withMessage('Address line 1 is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('pincode').trim().notEmpty().withMessage('Pincode is required'),
    validate,
  ],
  addressController.createAddress
);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
