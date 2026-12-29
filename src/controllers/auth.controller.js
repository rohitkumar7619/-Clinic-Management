const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/response');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.body);
  return sendResponse(res, 201, true, 'User registered successfully.', user);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendResponse(res, 200, true, 'Login successful.', result);
});

module.exports = {
  register,
  login,
};
