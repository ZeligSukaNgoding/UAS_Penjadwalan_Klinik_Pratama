const express = require('express');
const router = express.Router();

const {
  getAllMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  deleteMedicine
} = require('../controllers/medicineController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'doctor'), getAllMedicines);
router.get('/:id', roleMiddleware('admin', 'doctor'), getMedicineById);
router.post('/', roleMiddleware('admin'), createMedicine);
router.put('/:id', roleMiddleware('admin'), updateMedicine);
router.delete('/:id', roleMiddleware('admin'), deleteMedicine);

module.exports = router;
