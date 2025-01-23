const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const transporter = require('../utils/email');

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

        const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
        if (!isPasswordValid) {
            return res.status(400).send({ error: 'Ancien mot de passe incorrect' });
        }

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


exports.forgotPassword = async (req, res) => {
    const { email } = req.body;

    try {
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(404).send({ error: 'Aucun utilisateur trouvé avec cet email' });
        }

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        user.password_reset_token = token;
        user.token_expiry = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Réinitialisation de mot de passe',
            html: `<p>Bonjour ${user.username},</p>
                   <p>Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le lien ci-dessous pour réinitialiser :</p>
                   <a href="${process.env.CLIENT_URL}/reset-password?token=${token}">Réinitialiser le mot de passe</a>
                   <p>Ce lien expire dans 1 heure.</p>`,
        });

        res.status(200).send({ message: 'Email de réinitialisation envoyé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'envoi de l\'email de réinitialisation' });
    }
};


exports.resetPassword = async (req, res) => {
    const { token, newPassword } = req.body;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findOne({
            where: {
                id: decoded.id,
                password_reset_token: token,
                token_expiry: { [Op.gt]: new Date() },
            },
        });

        if (!user) {
            return res.status(400).send({ error: 'Lien de réinitialisation invalide ou expiré' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        user.password = hashedPassword;
        user.password_reset_token = null;
        user.token_expiry = null;
        await user.save();

        res.status(200).send({ message: 'Mot de passe réinitialisé avec succès' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la réinitialisation du mot de passe' });
    }
};
