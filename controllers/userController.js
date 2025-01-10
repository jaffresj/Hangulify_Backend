const User = require('../models/User');
const bcrypt = require('bcryptjs');

exports.getProfile = (req, res) => {
    res.status(200).send({
        message: 'Bienvenue dans votre profil',
        user: req.user, 
    });
};


exports.updateUserInfo = async (req, res) => {
    const { username } = req.body;
    const userId = req.user.id;

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).send({ error: 'Utilisateur non trouvé' });
        }

        user.username = username;
        await user.save();

        res.status(200).send({ message: 'Nom d\'utilisateur mis à jour avec succès', username: user.username });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la mise à jour du nom d\'utilisateur' });
    }
};


exports.updatePassword = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).send({ error: 'Utilisateur non trouvé' });
        }

        // Verification ancien mot de passe
        const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
        if (!isPasswordValid) {
            return res.status(400).send({ error: 'Ancien mot de passe incorrect' });
        }

        // Nouveau mot de passe
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        res.status(200).send({ message: 'Mot de passe mis à jour avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la mise à jour du mot de passe' });
    }
};


exports.deleteUser = async (req, res) => {
    const userId = req.user.id;

    try {
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).send({ error: 'Utilisateur non trouvé' });
        }

        await user.destroy();

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: true,
            sameSite: 'strict'
        });

        res.status(200).send({ message: 'Compte supprimé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la suppression du compte' });
    }
};
