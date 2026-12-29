const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/response');
const doctorService = require('../services/doctor.service');

const getDoctors = asyncHandler(async (req, res) => {
  const { specialization } = req.query;
  const doctors = await doctorService.searchDoctors(specialization);
  return sendResponse(res, 200, true, 'Doctors retrieved successfully.', doctors);
});

module.exports = {
  getDoctors,
};
