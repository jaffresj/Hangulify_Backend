const express = require('express');
const { verifyToken } = require('../middlewares/authMiddleware');
const { validateUpdatePassword } = require('../middlewares/validators');
const { getProfile, updateUserInfo, updatePassword, deleteUser } = require('../controllers/userController');
const router = express.Router();

// Route protégée
router.get('/profile', verifyToken, getProfile);
router.put('/update-username', verifyToken, updateUserInfo);
router.put('/update-password', verifyToken, validateUpdatePassword, updatePassword);
router.delete('/delete-account', verifyToken, deleteUser);

module.exports = router;
