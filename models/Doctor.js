// backend/models/Doctor.js
const mongoose = require('mongoose');

const doctorScheduleSchema = new mongoose.Schema({
  day: {
    type: String,
    required: [true, 'Day is required'],
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
  },
  location: {
    type: String,
    required: [true, 'Location name is required'],
  },
  locationId: {
    type: String,
    required: [true, 'Location ID is required'],
  },
  timeAllocation: {
    type: Number,
    required: [true, 'Time allocation is required'],
    default: 15, // Default 15 minutes per patient
  },
});

const doctorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
  },
  experience: {
    type: Number,
    required: [true, 'Experience is required'],
  },
  schedules: [doctorScheduleSchema],
  telemedicineEnabled: {
    type: Boolean,
    default: false,
  },
  fees: {
    consultation: {
      type: Number,
      required: [true, 'Consultation fee is required'],
    },
    emergencyCall: {
      type: Number,
      required: [true, 'Emergency call fee is required'],
    },
    houseVisit: {
      type: Number,
      required: [true, 'House visit fee is required'],
    },
  },
  ratings: {
    averageRating: {
      type: Number,
      default: 0,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
  },
});

module.exports = mongoose.model('Doctor', doctorSchema);