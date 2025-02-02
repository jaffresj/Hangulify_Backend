const express = require('express');
const { verifyToken } = require('../middlewares/authMiddleware');
const { validateUpdatePassword } = require('../middlewares/validators');
const { updateUserInfo, updatePassword, deleteUser, forgotPassword, resetPassword, getUser } = require('../controllers/userController');
const { getCoursesList, getCourse } = require('../controllers/courseController');
const router = express.Router();

router.put('/update-username', verifyToken, updateUserInfo);
router.put('/update-password', verifyToken, validateUpdatePassword, updatePassword);
router.delete('/delete-account', verifyToken, deleteUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/profile', verifyToken, getUser);
router.get('/courses/:id', verifyToken, getCourse);
router.get('/courses', verifyToken, getCoursesList);

module.exports = router;