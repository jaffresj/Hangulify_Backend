const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/authMiddleware');

const {
    getStudentHomeworks,
    getStudentHomeworkById,
    submitHomework,
    submitInteractiveHomework,
    autoEvaluateHomework,
} = require('../controllers/homeworkController');
const { getCourse } = require('../controllers/courseController');
const { getExerciseById } = require('../controllers/exerciseController');
const verifyHomeworkAccess = require('../middlewares/verifyHomeworkAccess');

router.get('/courses', verifyToken, verifyRole(['etudiant']), getCourse);

router.get('/homeworks', verifyToken, verifyRole(['etudiant']), getStudentHomeworks);
router.get('/homework/:id', verifyToken, verifyRole(['etudiant']), getStudentHomeworkById);
router.post('/homeworks/:homework_id/submit', verifyToken, verifyRole(['etudiant']), verifyHomeworkAccess, submitHomework);
router.post('/homeworks/:homework_id/submit-interactive', verifyToken, verifyRole(['etudiant']), verifyHomeworkAccess, submitInteractiveHomework);
router.get('/homeworks/:homework_id/auto-evaluate', verifyToken, verifyRole(['etudiant']), verifyHomeworkAccess, autoEvaluateHomework);

router.get('/exercises/:id', verifyToken, getExerciseById);

module.exports = router;
