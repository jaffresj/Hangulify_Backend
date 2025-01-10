const express = require('express');
const { verifyToken, verifyRole } = require('../middlewares/authMiddleware');
const {
    getStudents,
    inviteStudent,
    setCourseAccess,
} = require('../controllers/professorController');
const { 
    createCourse, 
    getCourse,
    updateCourse,
    deleteCourse,
} = require('../controllers/courseController');
const router = express.Router();

router.post('/courses', verifyToken, verifyRole('professor'), createCourse);
router.get('/courses/:id', verifyToken, verifyRole('professor'), getCourse);
router.put('/courses/:id', verifyToken, verifyRole('professor'), updateCourse);
router.delete('/courses/:id', verifyToken, verifyRole('professor'), deleteCourse);

router.get('/students', verifyToken, verifyRole('professor'), getStudents);
router.post('/students/invite', verifyToken, verifyRole('professor'), inviteStudent);
router.post('/courses/access', verifyToken, verifyRole('professor'), setCourseAccess);

module.exports = router;
