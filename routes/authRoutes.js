const express = require('express');
const { register, login, verifyEmail, refreshToken, logout, hasrefreshTokenVerif } = require('../controllers/authController');
const { verifyToken } = require("../middlewares/authMiddleware");
const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/verify-email', verifyEmail);
router.post('/refresh-token', refreshToken);
router.post('/logout', logout);
router.get("/validate-token", verifyToken, (req, res) => {
    res.status(200).send({ valid: true, user: req.user });
});
router.get('/has-refresh-token', hasrefreshTokenVerif);

module.exports = router;
