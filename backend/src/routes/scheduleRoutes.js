const express = require('express');
const router = express.Router();

const {
  getAllSchedules,
  getScheduleById,
  createSchedule,
  updateSchedule,
  updateScheduleStatus,
  deleteSchedule
} = require('../controllers/scheduleController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'doctor', 'patient'), getAllSchedules);
router.get('/:id', roleMiddleware('admin', 'doctor', 'patient'), getScheduleById);

router.post('/', roleMiddleware('admin'), createSchedule);
router.put('/:id', roleMiddleware('admin'), updateSchedule);
router.patch('/:id/status', roleMiddleware('admin', 'doctor'), updateScheduleStatus);
router.delete('/:id', roleMiddleware('admin'), deleteSchedule);

module.exports = router;
