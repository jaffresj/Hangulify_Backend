const express = require('express');
const { register, login, verifyEmail, refreshToken, logout } = require('../controllers/authController');
const router = express.Router();

// Routes d'authentification
router.post('/register', register);
router.post('/login', login);
router.get('/verify-email', verifyEmail);
router.post('/refresh-token', refreshToken);
router.post('/logout', logout);

module.exports = router;
