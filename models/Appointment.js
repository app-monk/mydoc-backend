// backend/models/Appointment.js
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true,
  },
  scheduleId: {
    type: String,
    required: [true, 'Schedule ID is required'],
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  time: {
    type: String,
    required: [true, 'Time is required'],
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
  },
  locationId: {
    type: String,
    required: [true, 'Location ID is required'],
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'],
    default: 'pending',
  },
  type: {
    type: String,
    enum: ['in-person', 'telemedicine'],
    default: 'in-person',
  },
  notes: {
    type: String,
    required: false,
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paymentMethod: {
    type: String,
    enum: ['credit-card', 'gcash', 'cash'],
    required: false,
  },
  paymentReference: {
    type: String,
    required: false,
  },
  fee: {
    type: Number,
    required: [true, 'Fee is required'],
  },
}, {
  timestamps: true
});

module.exports = mongoose.model('Appointment', appointmentSchema);