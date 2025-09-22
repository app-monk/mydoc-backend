// backend/controllers/paymentController.js
const Payment = require('../models/Payment');
const Appointment = require('../models/Appointment');
const axios = require('axios');

// Process payment using PayMongo
exports.processPayment = async (req, res) => {
  try {
    const { appointmentId, amount, method } = req.body;

    // Find appointment
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Create payment record
    const payment = await Payment.create({
      appointment: appointmentId,
      amount,
      method,
      status: 'pending',
    });

    // Process payment based on method
    let response;
    if (method === 'credit-card') {
      // Process credit card payment via PayMongo
      response = await axios.post('https://api.paymongo.com/v1/payments', {
        amount: amount * 100, // Convert to cents
        currency: 'PHP',
        source: {
          type: 'card',
          number: req.body.cardNumber,
          exp_month: req.body.expMonth,
          exp_year: req.body.expYear,
          cvc: req.body.cvc,
        },
      }, {
        headers: {
          'Authorization': `Basic ${Buffer.from(process.env.PAYMONGO_API_KEY + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
      });
    } else if (method === 'gcash') {
      // Process GCash payment via PayMongo
      response = await axios.post('https://api.paymongo.com/v1/payments', {
        amount: amount * 100,
        currency: 'PHP',
        source: {
          type: 'gcash',
          phone_number: req.body.phoneNumber,
        },
      }, {
        headers: {
          'Authorization': `Basic ${Buffer.from(process.env.PAYMONGO_API_KEY + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
      });
    } else if (method === 'cash') {
      // For cash payments, mark as paid immediately
      response = { data: { id: uuidv4(), status: 'success' } };
    }

    // Update payment status
    await Payment.findByIdAndUpdate(payment._id, {
      status: response.data.status,
      transactionId: response.data.id,
    });

    // Update appointment payment status
    await Appointment.findByIdAndUpdate(appointmentId, {
      paymentStatus: response.data.status === 'success' ? 'paid' : 'failed',
      paymentReference: response.data.id,
    });

    res.json({
      success: true,
      paymentId: payment._id,
      transactionId: response.data.id,
      status: response.data.status,
    });
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get payment details
exports.getPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    res.json(payment);
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};