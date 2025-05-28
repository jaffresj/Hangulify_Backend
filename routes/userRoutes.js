const express = require('express');
const { verifyToken, tokenInfo, checkSuspended } = require('../middlewares/authMiddleware');
const { validateUpdatePassword } = require('../middlewares/validators');
const { updateUserInfo, updatePassword, deleteUser, forgotPassword, resetPassword, getUser, getUserList, enableOtp2FA, set2FAMethod, get2faMethod } = require('../controllers/userController');
const { getCoursesList, getCourse } = require('../controllers/courseController');
const router = express.Router();

router.put('/update-username', verifyToken, checkSuspended, updateUserInfo);
router.put('/update-password', verifyToken, checkSuspended, validateUpdatePassword, updatePassword);
router.delete('/delete-account', verifyToken, checkSuspended, deleteUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/profile', verifyToken, checkSuspended, getUser);
router.get('/courses/:id', tokenInfo, getCourse);
router.get('/courses', tokenInfo, getCoursesList);
router.get('/list', verifyToken, getUserList);
router.post('/enable-otp-2fa', verifyToken, checkSuspended, enableOtp2FA);
router.post('/set-2fa-method', verifyToken, checkSuspended, set2FAMethod);
router.get('/2fa-method', verifyToken, checkSuspended, get2faMethod);


module.exports = router;