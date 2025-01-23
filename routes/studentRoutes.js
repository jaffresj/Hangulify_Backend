const express = require('express');
const router = express.Router();

const {
    getStudentHomeworks,
    submitHomework,
    submitInteractiveHomework,
    autoEvaluateHomework,
} = require('../controllers/homeworkController');
const { getCourse } = require('../controllers/courseController');
const verifyHomeworkAccess = require('../middlewares/verifyHomeworkAccess');


router.get('/courses', getCourse);

router.get('/homeworks', getStudentHomeworks);
router.post('/homeworks/:homework_id/submit', verifyHomeworkAccess, submitHomework);
router.post('/homeworks/:homework_id/submit-interactive', verifyHomeworkAccess, submitInteractiveHomework);
router.get('/homeworks/:homework_id/auto-evaluate', verifyHomeworkAccess, autoEvaluateHomework);

module.exports = router;
