const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/response');
const noteService = require('../services/note.service');

const createNote = asyncHandler(async (req, res) => {
  const note = await noteService.addDoctorNote(
    Number(req.params.appointmentId),
    req.user.id,
    req.body.note
  );
  return sendResponse(res, 201, true, 'Doctor note added successfully.', note);
});

const getNotes = asyncHandler(async (req, res) => {
  const notes = await noteService.getNotesForAppointment(
    Number(req.params.appointmentId),
    req.user
  );
  return sendResponse(res, 200, true, 'Doctor notes retrieved successfully.', notes);
});

module.exports = {
  createNote,
  getNotes,
};
