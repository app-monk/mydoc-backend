// backend/routes/appointments.js
const express = require('express');
const router = express.Router();
const {
  createAppointment,
  getUserAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
  getAvailableSlots
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');

router.get('/available/:doctorId/:date', getAvailableSlots);
router.post('/', protect, createAppointment);
router.get('/user', protect, getUserAppointments);
router.get('/doctor/:id', protect, authorize('doctor'), getDoctorAppointments);
router.put('/:id/status', protect, authorize('doctor'), updateAppointmentStatus);
router.put('/:id/cancel', protect, cancelAppointment);

module.exports = router;