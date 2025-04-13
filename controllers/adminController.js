const User = require('../models/User');
const PatchNote = require('../models/PatchNote');

const fs = require("fs");
const path = require("path");
const zlib = require('zlib');

exports.suspendUser = async (req, res) => {
  const userId = req.params.id;
  const { suspend } = req.body;
  try {
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).send({ error: "Utilisateur non trouvé" });
    user.isSuspended = suspend;
    await user.save();
    res.status(200).send({ message: `Utilisateur ${suspend ? "suspendu" : "réactivé"} avec succès` });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la modification du statut de l'utilisateur" });
  }
};

exports.changeUserRole = async (req, res) => {
  const userId = req.params.id;
  const { role } = req.body;
  try {
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).send({ error: "Utilisateur non trouvé" });
    user.role = role;
    await user.save();
    res.status(200).send({ message: "Rôle mis à jour avec succès" });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors du changement de rôle" });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'username', 'email', 'role', 'isSuspended', 'isApproved']
    });
    res.status(200).send({ users });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la récupération des utilisateurs" });
  }
};

exports.approveUser = async (req, res) => {
  const userId = req.params.id;
  try {
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).send({ error: "Utilisateur non trouvé" });
    
    user.isApproved = true;
    await user.save();
    
    res.status(200).send({ message: "Utilisateur approuvé avec succès" });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de l'approbation de l'utilisateur" });
  }
};


exports.getPatchNotes = async (req, res) => {
  try {
    const patchNotes = await PatchNote.findAll({
      where: { isFinished: false },
      order: [['created_at', 'DESC']]
    });
    res.status(200).send({ patchNotes });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la récupération des patch notes" });
  }
};


exports.createPatchNote = async (req, res) => {
  const { title, description, status } = req.body;
  try {
    const newPatchNote = await PatchNote.create({
      title,
      description,
      status,
      isFinished: false,
    });
    res.status(201).send({ patchNote: newPatchNote });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la création de la patch note" });
  }
};


exports.finishPatchNote = async (req, res) => {
  const { id } = req.params;
  try {
    const patchNote = await PatchNote.findByPk(id);
    if (!patchNote) {
      return res.status(404).send({ error: "Patch note non trouvée" });
    }
    patchNote.isFinished = true;
    await patchNote.save();
    res.status(200).send({ message: "Patch note marquée comme terminée" });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la mise à jour de la patch note" });
  }
};

exports.startPatchNote = async (req, res) => {
  const { id } = req.params;
  try {
    const patchNote = await PatchNote.findByPk(id);
    if (!patchNote) {
      return res.status(404).send({ error: "Patch note non trouvée" });
    }
    patchNote.status = 'in-progress';
    await patchNote.save();
    res.status(200).send({ message: "Patch note marquée comme en cours" });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Erreur lors de la mise à jour de la patch note" });
  }
};

exports.logs = async (req, res) => {
  const logsDir = path.join(__dirname, '../logs');
  fs.readdir(logsDir, (err, files) => {
    if (err) {
      return res.status(500).json({ error: "Erreur lors de la lecture des fichiers de logs" });
    }
    const logFiles = files.filter(file => (file.endsWith('.log') || file.endsWith('.gz')) && file.startsWith('app-'));

    if (req.query.file) {
      const filePath = path.join(logsDir, req.query.file);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "Fichier de log non trouvé" });
      }
      if (filePath.endsWith('.gz')) {
        fs.readFile(filePath, (err, data) => {
          if (err) {
            return res.status(500).json({ error: "Erreur lors de la lecture du fichier" });
          }
          zlib.gunzip(data, (err, decompressed) => {
            if (err) {
              return res.status(500).json({ error: "Erreur lors de la décompression du fichier" });
            }
            res.setHeader('Content-Type', 'text/plain');
            res.send(decompressed.toString());
          });
        });
      } else {
        return res.sendFile(filePath);
      }
    } else {
      res.status(200).send({ logs: logFiles });
    }
  });
};