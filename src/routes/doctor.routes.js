const express = require('express');
const doctorController = require('../controllers/doctor.controller');
const validate = require('../middleware/validate.middleware');
const { searchDoctorsQuerySchema } = require('../validators/doctor.validator');

const router = express.Router();

router.get('/', validate(searchDoctorsQuerySchema, 'query'), doctorController.getDoctors);

module.exports = router;
