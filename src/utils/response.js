/**
 * Sends a standardized JSON API response: { success, message, data? }.
 */
function sendResponse(res, statusCode, success, message, data = undefined) {
  const payload = { success, message };
  if (data !== undefined) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendResponse,
};
