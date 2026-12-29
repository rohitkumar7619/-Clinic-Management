const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/response');
const patientService = require('../services/patient.service');

const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await patientService.getPatientProfileByUserId(req.user.id);
  return sendResponse(res, 200, true, 'Patient profile retrieved successfully.', profile);
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await patientService.updatePatientProfile(req.user.id, req.body);
  return sendResponse(res, 200, true, 'Patient profile updated successfully.', profile);
});

const getPatientById = asyncHandler(async (req, res) => {
  const profile = await patientService.getPatientProfileForDoctor(
    req.user.id,
    Number(req.params.patientId)
  );
  return sendResponse(res, 200, true, 'Patient profile retrieved successfully.', profile);
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  getPatientById,
};
