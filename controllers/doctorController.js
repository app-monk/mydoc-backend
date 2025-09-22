// backend/controllers/doctorController.js
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// Get all doctors
exports.getDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find().populate('user', 'name email');
    res.json(doctors);
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get doctor by ID
exports.getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('user', 'name email');
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    res.json(doctor);
  } catch (error) {
    console.error('Get doctor by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create new doctor profile
exports.createDoctor = async (req, res) => {
  try {
    const { specialization, experience, schedules, telemedicineEnabled, fees } = req.body;

    // Check if user exists and has doctor role
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'doctor') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Check if doctor profile already exists
    const existingDoctor = await Doctor.findOne({ user: req.user.id });
    if (existingDoctor) {
      return res.status(400).json({ message: 'Doctor profile already exists' });
    }

    const doctor = await Doctor.create({
      user: req.user.id,
      specialization,
      experience,
      schedules,
      telemedicineEnabled,
      fees,
    });

    res.status(201).json(doctor);
  } catch (error) {
    console.error('Create doctor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update doctor profile
exports.updateDoctor = async (req, res) => {
  try {
    const { specialization, experience, schedules, telemedicineEnabled, fees } = req.body;

    // Verify doctor is updating their own profile
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update doctor profile
    const updatedDoctor = await Doctor.findByIdAndUpdate(
      doctor._id,
      { specialization, experience, schedules, telemedicineEnabled, fees },
      { new: true, runValidators: true }
    );

    res.json(updatedDoctor);
  } catch (error) {
    console.error('Update doctor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Add schedule to doctor
exports.addSchedule = async (req, res) => {
  try {
    const { day, startTime, endTime, location, locationId, timeAllocation } = req.body;

    // Verify doctor is updating their own profile
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Add new schedule
    doctor.schedules.push({
      day,
      startTime,
      endTime,
      location,
      locationId,
      timeAllocation
    });

    await doctor.save();

    res.json(doctor);
  } catch (error) {
    console.error('Add schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update schedule
exports.updateSchedule = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    const { day, startTime, endTime, location, locationId, timeAllocation } = req.body;

    // Verify doctor is updating their own profile
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Find and update schedule
    const schedule = doctor.schedules.id(scheduleId);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    schedule.day = day;
    schedule.startTime = startTime;
    schedule.endTime = endTime;
    schedule.location = location;
    schedule.locationId = locationId;
    schedule.timeAllocation = timeAllocation;

    await doctor.save();

    res.json(doctor);
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove schedule
exports.removeSchedule = async (req, res) => {
  try {
    const { scheduleId } = req.params;

    // Verify doctor is updating their own profile
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Remove schedule
    doctor.schedules.pull(scheduleId);
    await doctor.save();

    res.json({ message: 'Schedule removed successfully' });
  } catch (error) {
    console.error('Remove schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};