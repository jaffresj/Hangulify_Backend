const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');

const upload = require('../middlewares/uploads');

const {
    getStudentHomeworks,
    getStudentHomeworkById,
    submitHomework,
} = require('../controllers/homeworkController');

router.get('/homeworks', verifyToken, checkSuspended, verifyRole(['etudiant']), getStudentHomeworks);
router.get('/homework/:id', verifyToken, checkSuspended, verifyRole(['etudiant']), getStudentHomeworkById);
router.post('/homeworks/:homework_id/submit', verifyToken, checkSuspended, verifyRole(['etudiant']), upload.any(), submitHomework);

module.exports = router;
