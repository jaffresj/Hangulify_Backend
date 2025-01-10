const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const transporter = require('../utils/email');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Role = require('../models/Role');

exports.register = async (req, res) => {
    const { email, password, username, role } = req.body;

    try {
        // Vérifier si le rôle existe
        const roleExists = await Role.findOne({ where: { role } });
        if (role != "etudiant" && role != "professeur" && !roleExists) return res.status(400).send({ error: 'Rôle invalide' });

        // Vérifier si l'email existe
        const userExists = await User.findOne({ where: { email } });
        if (userExists) return res.status(400).send({ error: 'Email déjà utilisé' });

        // Hasher le mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // Générez un jeton de vérification unique
        const verificationToken = uuidv4();

        // Créer l'utilisateur
        const newUser = await User.create({
            email,
            password: hashedPassword,
            username,
            role,
            isVerified: false,
            verificationToken,
        });

        // Envoyer un email de vérification
        const verificationUrl = `${process.env.FRONTEND_URL}/auth/verify-email?token=${verificationToken}`;
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: newUser.email,
            subject: 'Vérifiez votre compte',
            html: `<p>Bonjour ${username},</p>
                   <p>Cliquez sur le lien ci-dessous pour vérifier votre compte :</p>
                   <a href="${verificationUrl}">${verificationUrl}</a>`,
        });

        res.status(201).send({
            message: 'Utilisateur enregistré avec succès. Vérifiez votre email pour activer votre compte.',
        });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'enregistrement' });
    }
};


exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).send({ error: 'Utilisateur non trouvé' });

        if (!user.isVerified) {
            return res.status(400).send({ error: 'Votre compte n\'est pas vérifié. Vérifiez votre email.' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return res.status(400).send({ error: 'Mot de passe incorrect' });

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        const refreshToken = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.status(200).send({ message: 'Connexion réussie', token });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la connexion' });
    }
};


exports.verifyEmail = async (req, res) => {
    const { token } = req.query;

    try {
        // Rechercher l'utilisateur par token
        const user = await User.findOne({ where: { verificationToken: token } });
        if (!user) return res.status(400).send({ error: 'Token invalide ou utilisateur non trouvé' });

        // Mettre à jour isVerified
        user.isVerified = true;
        user.verificationToken = null;
        await user.save();

        res.status(200).send({ message: 'Compte vérifié avec succès. Vous pouvez maintenant vous connecter.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la vérification du compte.' });
    }
};


exports.refreshToken = async (req, res) => {
    const { refreshToken } = req.cookies; // Récupérer le refresh token du cookie

    if (!refreshToken) {
        return res.status(403).send({ error: 'Refresh token manquant' });
    }

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        // Générer un nouveau access token
        const newAccessToken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        );

        // Générer un nouveau refresh token
        const newRefreshToken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        // Envoyer le nouveau refresh token dans un cookie sécurisé
        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.status(200).send({ accessToken: newAccessToken });
    } catch (error) {
        console.error(error);
        res.status(403).send({ error: 'Refresh token invalide ou expiré' });
    }
};


exports.logout = (req, res) => {
    res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: true,
        sameSite: 'strict'
    });
    res.status(200).send({ message: 'Déconnecté avec succès' });
};

