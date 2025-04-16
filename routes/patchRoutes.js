const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');


const patchNoteController = require('../controllers/patchNoteController');

router.get('/released', patchNoteController.getReleased);
router.get('/upcoming', patchNoteController.getUpcoming);


router.get('/', verifyToken, checkSuspended, verifyRole(), patchNoteController.getAll);
router.post('/', verifyToken, checkSuspended, verifyRole(), patchNoteController.createPatchNote);
router.put('/:id', verifyToken, checkSuspended, verifyRole(), patchNoteController.updatePatchNote);
router.post('/:id/release', verifyToken, checkSuspended, verifyRole(), patchNoteController.releasePatch);
router.post('/:id/comments', verifyToken, checkSuspended, verifyRole(), patchNoteController.addComment);
router.put('/:id/status', verifyToken, checkSuspended, verifyRole(), patchNoteController.updateStatus);
router.delete('/:id', verifyToken, checkSuspended, verifyRole(), patchNoteController.deletePatchNote);

module.exports = router;
