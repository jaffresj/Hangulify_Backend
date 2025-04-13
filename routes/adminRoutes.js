const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, verifyRole, checkSuspended } = require('../middlewares/authMiddleware');
const ipBlacklist = require('../middlewares/ipBlacklist');


router.put('/users/:id/suspend', verifyToken, checkSuspended, verifyRole(), adminController.suspendUser);
router.put('/users/:id/role', verifyToken, checkSuspended, verifyRole(), adminController.changeUserRole);
router.get('/users', verifyToken, checkSuspended, verifyRole(), adminController.getAllUsers);
router.put('/users/:id/approve', verifyToken, checkSuspended, verifyRole(), adminController.approveUser);

router.get('/patch-notes/', adminController.getPatchNotes);
router.post('/patch-notes/', verifyToken, checkSuspended, verifyRole(), adminController.createPatchNote);
router.put('/patch-notes/:id/finish', verifyToken, checkSuspended, verifyRole(), adminController.finishPatchNote);
router.put('/patch-notes/:id/start', verifyToken, checkSuspended, verifyRole(), adminController.startPatchNote);

router.get('/logs', verifyToken, checkSuspended, verifyRole(), adminController.logs);

router.get('/ipBan', verifyToken, checkSuspended, verifyRole('admin'), (req, res) => {
  res.status(200).send({ bannedIPs: ipBlacklist.getBannedIPs() });
});
router.post('/ipBan', verifyToken, checkSuspended, verifyRole('admin'), (req, res) => {
  const { ip } = req.body;
  if (!ip) return res.status(400).send({ error: 'Aucune adresse IP fournie' });
  ipBlacklist.banIP(ip);
  res.status(201).send({ message: `Adresse IP ${ip} ajoutée à la blacklist` });
});
router.delete('/ipBan/:ip', verifyToken, checkSuspended, verifyRole('admin'), (req, res) => {
  const { ip } = req.params;
  ipBlacklist.unbanIP(ip);
  res.status(200).send({ message: `Adresse IP ${ip} retirée de la blacklist` });
});


module.exports = router;