const express = require('express');
const router = express.Router();

const {
  getAllMedicineRecommendations,
  createMedicineRecommendation
} = require('../controllers/medicineController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'doctor'), getAllMedicineRecommendations);
router.post('/', roleMiddleware('doctor'), createMedicineRecommendation);

module.exports = router;
