const express = require('express');
const { body } = require('express-validator');
const supportController = require('../controllers/supportController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

router.get('/my', supportController.getMyTickets);
router.post(
  '/',
  [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    validate,
  ],
  supportController.createTicket
);

module.exports = router;
