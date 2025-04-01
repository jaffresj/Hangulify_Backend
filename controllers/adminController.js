const User = require('../models/User');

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