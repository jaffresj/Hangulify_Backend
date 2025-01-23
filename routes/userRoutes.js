const express = require('express');
const { verifyToken } = require('../middlewares/authMiddleware');
const { validateUpdatePassword } = require('../middlewares/validators');
const { getProfile, updateUserInfo, updatePassword, deleteUser, forgotPassword, resetPassword } = require('../controllers/userController');
const router = express.Router();

router.get('/profile', verifyToken, getProfile);
router.put('/update-username', verifyToken, updateUserInfo);
router.put('/update-password', verifyToken, validateUpdatePassword, updatePassword);
router.delete('/delete-account', verifyToken, deleteUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
