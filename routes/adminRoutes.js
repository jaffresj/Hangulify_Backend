const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');

router.put('/users/:id/suspend', verifyToken, checkSuspended, verifyRole(), adminController.suspendUser);
router.put('/users/:id/role', verifyToken, checkSuspended, verifyRole(), adminController.changeUserRole);
router.get('/users', verifyToken, checkSuspended, verifyRole(), adminController.getAllUsers);
router.put('/users/:id/approve', verifyToken, checkSuspended, verifyRole(), adminController.approveUser);

router.get('/patch-notes/', adminController.getPatchNotes);
router.post('/patch-notes/', verifyToken, checkSuspended, verifyRole(), adminController.createPatchNote);
router.put('/patch-notes/:id/finish', verifyToken, checkSuspended, verifyRole(), adminController.finishPatchNote);
router.put('/patch-notes/:id/start', verifyToken, checkSuspended, verifyRole(), adminController.startPatchNote);

router.get('/logs', verifyToken, checkSuspended, verifyRole(), adminController.logs);


module.exports = router;