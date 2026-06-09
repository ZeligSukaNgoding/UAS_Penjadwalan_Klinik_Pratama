const express = require('express');
const router = express.Router();

const {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient
} = require('../controllers/patientController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', roleMiddleware('admin'), getAllPatients);
router.get('/:id', roleMiddleware('admin'), getPatientById);
router.post('/', roleMiddleware('admin'), createPatient);
router.put('/:id', roleMiddleware('admin'), updatePatient);
router.delete('/:id', roleMiddleware('admin'), deletePatient);

module.exports = router;
