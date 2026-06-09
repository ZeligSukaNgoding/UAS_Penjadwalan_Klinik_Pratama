const express = require('express');
const router = express.Router();

const {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor
} = require('../controllers/doctorController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', roleMiddleware('admin'), getAllDoctors);
router.get('/:id', roleMiddleware('admin'), getDoctorById);
router.post('/', roleMiddleware('admin'), createDoctor);
router.put('/:id', roleMiddleware('admin'), updateDoctor);
router.delete('/:id', roleMiddleware('admin'), deleteDoctor);

module.exports = router;
