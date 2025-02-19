const upload = require('../middlewares/uploads');

const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middlewares/authMiddleware');

const {
    getExercises,
    createExercise,
    updateExercise,
    deleteExercise,
    getExercisesByProfessor,
} = require('../controllers/exerciseController');
const {
    createCourse,
    updateCourse,
    deleteCourse,
} = require('../controllers/courseController');
const {
    assignHomework,
    getAssignedHomeworks,
    addCommentToSubmission,
    getSubmissionHistory,
} = require('../controllers/homeworkController');
const {
    getStudents,
    inviteStudent,
    updateStudentsList,
    getCoursesByProfessor,
} = require('../controllers/professorController');
const verifyHomeworkAccess = require('../middlewares/verifyHomeworkAccess');

router.get('/exercises', verifyToken, verifyRole(['professeur']), getExercises);
router.post('/exercises', verifyToken, verifyRole(['professeur']), createExercise);
router.put('/exercises/:id', verifyToken, verifyRole(['professeur']), updateExercise);
router.delete('/exercises/:id', verifyToken, verifyRole(['professeur']), deleteExercise);
router.get('/:professorId/exercises', verifyToken, verifyRole(['professeur']), getExercisesByProfessor);

router.post('/courses', verifyToken, verifyRole(['professeur']), upload.any(), createCourse);
router.put('/courses/:id', verifyToken, verifyRole(['professeur']), upload.any(), updateCourse);
router.delete('/courses/:id', verifyToken, verifyRole(['professeur']), deleteCourse);
router.get('/courses', verifyToken, verifyRole(['professeur']), getCoursesByProfessor);

router.post('/homeworks', verifyToken, verifyRole(['professeur']), upload.any(), assignHomework);
router.get('/homeworks', verifyToken, verifyRole(['professeur']), getAssignedHomeworks);
router.post('/homeworks/:id/comments', verifyToken, verifyRole(['professeur']), verifyHomeworkAccess, addCommentToSubmission);
router.get('/homeworks/:homework_id/students/:student_id/history', verifyToken, verifyRole(['professeur']), verifyHomeworkAccess, getSubmissionHistory);

router.get('/students', verifyToken, verifyRole(['professeur']), getStudents);
router.post('/students/invite', verifyToken, verifyRole(['professeur']), inviteStudent);
router.put('/students', verifyToken, verifyRole(['professeur']), updateStudentsList);

module.exports = router;
