const upload = require('../middlewares/uploads');

const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');

const {
    createCourse,
    updateCourse,
    deleteCourse,
} = require('../controllers/courseController');
const {
    assignHomework,
    getAssignedHomeworks,
    addCommentToSubmission,
    getHomeworkSubmissions, 
    updateHomework, 
    deleteHomework      
} = require('../controllers/homeworkController');
const {
    getStudents,
    inviteStudent,
    updateStudentsList,
    getCoursesByProfessor,
} = require('../controllers/professorController');

router.post('/courses', verifyToken, checkSuspended, verifyRole(['professeur']), upload.any(), createCourse);
router.put('/courses/:id', verifyToken, checkSuspended, verifyRole(['professeur']), upload.any(), updateCourse);
router.delete('/courses/:id', verifyToken, checkSuspended, verifyRole(['professeur']), deleteCourse);
router.get('/courses', verifyToken, checkSuspended, verifyRole(['professeur']), getCoursesByProfessor);

router.post('/homeworks', verifyToken, checkSuspended, verifyRole(['professeur']), upload.any(), assignHomework);
router.get('/homeworks', verifyToken, checkSuspended, verifyRole(['professeur']), getAssignedHomeworks);
router.post('/homeworks/:id/comments', verifyToken, checkSuspended, verifyRole(['professeur']), addCommentToSubmission);
router.get('/homeworks/:id/submissions', verifyToken, checkSuspended, verifyRole(['professeur']), getHomeworkSubmissions);
router.put('/homeworks/:id', verifyToken, checkSuspended, verifyRole(['professeur']), upload.any(), updateHomework);
router.delete('/homeworks/:id', verifyToken, checkSuspended, verifyRole(['professeur']), deleteHomework);

router.get('/students', verifyToken, checkSuspended, verifyRole(['professeur']), getStudents);
router.post('/students/invite', verifyToken, checkSuspended, verifyRole(['professeur']), inviteStudent);
router.put('/students', verifyToken, checkSuspended, verifyRole(['professeur']), updateStudentsList);

module.exports = router;
