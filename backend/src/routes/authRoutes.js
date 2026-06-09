const express = require('express');
const router = express.Router();

const { login, patientLogin, profile } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/patient-login', patientLogin);
router.get('/profile', authMiddleware, profile);

module.exports = router;
