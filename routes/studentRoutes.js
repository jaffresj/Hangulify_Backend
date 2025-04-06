const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');

const upload = require('../middlewares/uploads');

const {
    getStudentHomeworks,
    getStudentHomeworkById,
    submitHomework,
    verifSendSubmission,
} = require('../controllers/homeworkController');

router.get('/homeworks', verifyToken, checkSuspended, verifyRole(['etudiant']), getStudentHomeworks);
router.get('/homework/:id', verifyToken, checkSuspended, verifyRole(['etudiant']), getStudentHomeworkById);
router.post('/homeworks/:homework_id/submit', verifyToken, checkSuspended, verifyRole(['etudiant']), upload.any(), submitHomework);
router.get('/homework/:homework_id/submit', verifyToken, checkSuspended, verifyRole(['etudiant']), verifSendSubmission);

module.exports = router;
