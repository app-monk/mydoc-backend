// backend/routes/payments.js
const express = require('express');
const router = express.Router();
const {
  processPayment,
  getPayment,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.post('/', protect, processPayment);
router.get('/:id', protect, getPayment);

module.exports = router;