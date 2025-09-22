// backend/controllers/appointmentController.js
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// Helper function to generate time slots
const generateTimeSlots = (startTime, endTime, duration) => {
  const slots = [];
  const start = new Date(`2000-01-01T${startTime}`);
  const end = new Date(`2000-01-01T${endTime}`);
  
  let current = new Date(start);
  
  while (current < end) {
    const next = new Date(current);
    next.setMinutes(next.getMinutes() + duration);
    
    if (next <= end) {
      slots.push({
        startTime: current.toTimeString().substring(0, 5),
        endTime: next.toTimeString().substring(0, 5)
      });
    }
    
    current = next;
  }
  
  return slots;
};

// Get available time slots for a doctor on a specific date
exports.getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    
    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD' });
    }
    
    // Find doctor
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Get day of week
    const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    
    // Find schedules for that day
    const daySchedules = doctor.schedules.filter(schedule => schedule.day === dayOfWeek);
    
    if (daySchedules.length === 0) {
      return res.json({ availableSlots: [] });
    }
    
    // Get existing appointments for that date
    const existingAppointments = await Appointment.find({
      doctor: doctorId,
      date: new Date(date),
      status: { $in: ['pending', 'confirmed'] }
    });
    
    // Generate available slots for each schedule
    const allSlots = [];
    
    for (const schedule of daySchedules) {
      const slots = generateTimeSlots(
        schedule.startTime, 
        schedule.endTime, 
        schedule.timeAllocation
      );
      
      // Filter out booked slots
      const bookedTimes = existingAppointments
        .filter(appt => appt.scheduleId === schedule._id.toString())
        .map(appt => appt.time);
      
      const availableSlots = slots
        .filter(slot => !bookedTimes.includes(slot.startTime))
        .map(slot => ({
          ...slot,
          isBooked: false
        }));
      
      // Add booked slots for reference
      const bookedSlotObjects = slots
        .filter(slot => bookedTimes.includes(slot.startTime))
        .map(slot => ({
          ...slot,
          isBooked: true
        }));
      
      allSlots.push({
        scheduleId: schedule._id,
        location: schedule.location,
        locationId: schedule.locationId,
        timeAllocation: schedule.timeAllocation,
        slots: [...availableSlots, ...bookedSlotObjects]
      });
    }
    
    res.json({ availableSlots: allSlots });
  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create new appointment
exports.createAppointment = async (req, res) => {
  try {
    const { doctorId, scheduleId, date, time, type, notes, paymentMethod } = req.body;

    // Validate required fields
    if (!doctorId || !scheduleId || !date || !time) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Find the specific schedule
    const schedule = doctor.schedules.id(scheduleId);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    // Check if appointment time is available
    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      scheduleId: scheduleId,
      date: new Date(date),
      time,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(400).json({ message: 'This time slot is already booked' });
    }

    // Validate time is within schedule
    const timeSlots = generateTimeSlots(
      schedule.startTime,
      schedule.endTime,
      schedule.timeAllocation
    );
    
    const isValidTime = timeSlots.some(slot => slot.startTime === time);
    if (!isValidTime) {
      return res.status(400).json({ message: 'Selected time is not within the doctor\'s schedule' });
    }

    // Get fee based on appointment type
    let fee = doctor.fees.consultation;
    if (type === 'telemedicine') {
      fee = doctor.fees.consultation; // You might want different fees for telemedicine
    }

    // Create appointment
    const appointment = await Appointment.create({
      user: req.user.id,
      doctor: doctorId,
      scheduleId,
      date,
      time,
      location: schedule.location,
      locationId: schedule.locationId,
      type,
      notes,
      paymentMethod,
      fee,
    });

    res.status(201).json(appointment);
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user's appointments
exports.getUserAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ user: req.user.id })
      .populate({
        path: 'doctor',
        populate: {
          path: 'user',
          select: 'name'
        }
      })
      .sort({ createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    console.error('Get user appointments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get doctor's appointments
exports.getDoctorAppointments = async (req, res) => {
  try {
    // Verify doctor is accessing their own appointments
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const appointments = await Appointment.find({ doctor: doctor._id })
      .populate({
        path: 'user',
        select: 'name email'
      })
      .sort({ date: 1, time: 1 });
    res.json(appointments);
  } catch (error) {
    console.error('Get doctor appointments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update appointment status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    // Verify doctor is accessing their own appointments
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, doctor: doctor._id },
      { status },
      { new: true }
    ).populate('user');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Cancel appointment
exports.cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    
    const appointment = await Appointment.findById(id);
    
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    // Check if user is authorized to cancel (either the patient or doctor)
    const doctor = await Doctor.findOne({ user: req.user.id });
    const isDoctor = doctor && appointment.doctor.toString() === doctor._id.toString();
    const isPatient = appointment.user.toString() === req.user.id;
    
    if (!isDoctor && !isPatient) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }
    
    // Check if appointment is too close to current date (implement your cancellation policy)
    const appointmentDate = new Date(appointment.date);
    const today = new Date();
    const timeDiff = appointmentDate.getTime() - today.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);
    
    if (daysDiff < 2) {
      return res.status(400).json({ 
        message: 'Appointments can only be cancelled 2 days or more before the scheduled date' 
      });
    }
    
    appointment.status = 'cancelled';
    await appointment.save();
    
    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};