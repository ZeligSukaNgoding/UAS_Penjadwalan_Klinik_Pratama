const express = require('express');
const router = express.Router();

const {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard
} = require('../controllers/dashboardController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/admin', roleMiddleware('admin'), getAdminDashboard);
router.get('/doctor', roleMiddleware('doctor'), getDoctorDashboard);
router.get('/patient', roleMiddleware('patient'), getPatientDashboard);

module.exports = router;
