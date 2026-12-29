const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/response');
const appointmentService = require('../services/appointment.service');

const createAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.createAppointment(req.user.id, req.body);
  return sendResponse(res, 201, true, 'Appointment requested successfully.', appointment);
});

const getAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.listAppointmentsForUser(
    req.user.id,
    req.user.role
  );
  return sendResponse(res, 200, true, 'Appointments retrieved successfully.', appointments);
});

const updateStatus = asyncHandler(async (req, res) => {
  const updated = await appointmentService.updateAppointmentStatus(
    Number(req.params.id),
    req.user.id,
    req.body.status
  );
  return sendResponse(res, 200, true, `Appointment status updated to ${req.body.status}.`, updated);
});

module.exports = {
  createAppointment,
  getAppointments,
  updateStatus,
};
