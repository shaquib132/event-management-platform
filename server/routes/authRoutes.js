const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/register', uploadLogo, register);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
