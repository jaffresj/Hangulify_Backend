const express = require('express');
const router = express.Router();

const {
    getExercises,
    createExercise,
    updateExercise,
    deleteExercise,
} = require('../controllers/exerciseController');
const {
    createCourse,
    updateCourse,
    deleteCourse,
    getCourse,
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
    setCourseAccess,
} = require('../controllers/professorController');
const verifyHomeworkAccess = require('../middlewares/verifyHomeworkAccess');


router.get('/exercises', getExercises);
router.post('/exercises', createExercise);
router.put('/exercises/:id', updateExercise);
router.delete('/exercises/:id', deleteExercise);

router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);
router.get('/courses/:id', getCourse);

router.post('/homeworks', assignHomework);
router.get('/homeworks', getAssignedHomeworks);
router.post('/homeworks/:id/comments', verifyHomeworkAccess, addCommentToSubmission);
router.get('/homeworks/:homework_id/students/:student_id/history', verifyHomeworkAccess, getSubmissionHistory);

router.get('/students', getStudents);
router.post('/students/invite', inviteStudent);
router.post('/courses/:id/access', setCourseAccess);

module.exports = router;
