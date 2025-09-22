// backend/routes/doctors.js
const express = require('express');
const router = express.Router();
const {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  addSchedule,
  updateSchedule,
  removeSchedule
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getDoctors);
router.get('/:id', getDoctorById);
router.post('/', protect, authorize('doctor'), createDoctor);
router.put('/profile', protect, authorize('doctor'), updateDoctor);
router.post('/schedule', protect, authorize('doctor'), addSchedule);
router.put('/schedule/:scheduleId', protect, authorize('doctor'), updateSchedule);
router.delete('/schedule/:scheduleId', protect, authorize('doctor'), removeSchedule);

module.exports = router;