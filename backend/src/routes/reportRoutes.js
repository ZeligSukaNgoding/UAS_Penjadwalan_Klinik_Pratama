const express = require('express');
const router = express.Router();

const { getDailyReport } = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/daily', roleMiddleware('admin'), getDailyReport);

module.exports = router;
