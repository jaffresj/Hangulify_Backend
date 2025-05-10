const express = require('express');
const router  = express.Router();
const { verifyToken } = require("../middlewares/authMiddleware");
const chatCtrl = require('../controllers/chatController');
const chatUpload = require('../middlewares/chatUpload');

router.get('/', verifyToken, chatCtrl.listRooms);
router.post('/', verifyToken, chatCtrl.createRoom);

router.get('/:roomId/messages', verifyToken, chatCtrl.getHistory);

router.post('/upload', verifyToken, chatUpload.single('file'), chatCtrl.uploadFile);


module.exports = router;
