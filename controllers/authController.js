const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const transporter = require('../utils/email');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Role = require('../models/Role');
const { encrypt, decrypt } = require('../utils/cryptoUtils');
const handlebars = require('handlebars');
const speakeasy = require('speakeasy');

const fs = require('fs');
const path = require('path');
const configPath = path.join(__dirname, '../config/maintenance.json');

const emailCodes = new Map();

exports.register = async (req, res) => {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

    if (config.maintenance && config.pages.includes('Signup')) {
        return res.status(503).send({ error: 'Inscription temporairement désactivée' });
    }

    const { email, password, username, role, lang } = req.body;

    try {
        const roleExists = await Role.findOne({ where: { role } });
        if (role != "etudiant" && role != "professor" && !roleExists) {
            return res.status(400).send({ error: 'Rôle invalide' });
        }

        const encryptEmail = encrypt(email);

        const userExists = await User.findOne({ where: { email } });
        if (userExists) {
            return res.status(400).send({ error: 'Email déjà utilisé' });
        }

        const usernameExists = await User.findOne({ where: { username } });
        if (usernameExists) {
            return res.status(400).send({ error: 'Nom d\'utilisateur déjà utilisé' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const verificationToken = uuidv4();

        const newUser = await User.create({
            email: encryptEmail,
            password: hashedPassword,
            username,
            role,
            isVerified: false,
            verificationToken,
            isApproved: role === 'professor' ? false : true  
        });

        let pathToTemplate = '../templateMails/enVerificationEmail.hbs';
        let subject = 'Verify your account';

        if (lang === "fr") {
            pathToTemplate = '../templateMails/frVerificationEmail.hbs';
            subject = 'Vérifiez votre compte';
        } else if (lang === "kr") {
            pathToTemplate = '../templateMails/krVerificationEmail.hbs';
            subject = '계정을 확인하세요';
        }

        const templateSource = fs.readFileSync(path.join(__dirname, pathToTemplate), 'utf-8');
        const template = handlebars.compile(templateSource);

        const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

        const emailContent = template({
            username,
            verificationUrl,
        });
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: newUser.email,
                subject: subject,
                html: emailContent,
            });
            console.log("✅ Email envoyé");
        } catch (error) {
            console.error("❌ Erreur envoi email :", error);
        }

        res.status(201).send({
            message: 'Utilisateur enregistré avec succès. Vérifiez votre email pour activer votre compte.',
        });
    } catch (error) {
        await User.destroy({ where: { id: newUser.id } });
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de l\'enregistrement' });
    }
};


exports.login = async (req, res) => {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

    if (config.maintenance && config.pages.includes('Login')) {
        return res.status(503).send({ error: 'Connexion temporairement désactivée' });
    }

    const { email, password, lang } = req.body;

    try {
        const encryptedEmail = encrypt(email);
        const user = await User.findOne({ where: { email: encryptedEmail } });
        if (!user) return res.status(400).send({ error: 'Échec de la connexion. Veuillez vérifier vos identifiants.' });

        if (!user.isVerified) {
            return res.status(400).send({ error: 'Votre compte n\'est pas vérifié. Vérifiez votre email.' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return res.status(400).send({ error: 'Échec de la connexion. Veuillez vérifier vos identifiants.' });

        if (user.isSuspended) {
            return res.status(403).send({ error: 'Votre compte a été suspendu. Contactez l\'administrateur.' });
        }

        if(user.role === 'professeur' && !user.isApproved) {
            return res.status(403).send({ error: "Votre compte doit être approuvé par un administrateur." });
        }

        user.lang = lang;
        await user.save();

        if (!user.twoFactorEnabled) {
            return sendTokens(res, user);
        }

        if (user.twoFactorMethod === 'email') {
            const code = Math.floor(100000 + Math.random()*900000).toString();
            emailCodes.set(user.id, { code, expires: Date.now() + 5*60*1000 });

            let pathToTemplate = '../templateMails/enCode2Fa.hbs';
            let subject = 'Your Two-Factor Authentication Code';
            if (lang === "fr") {
                pathToTemplate = '../templateMails/frCode2Fa.hbs';
                subject = 'Votre code de connexion';
            } else if (lang === "kr") {
                pathToTemplate = '../templateMails/krCode2Fa.hbs';
                subject = '2단계 인증 코드';
            }

            const templateSource = fs.readFileSync(path.join(__dirname, pathToTemplate), 'utf-8');
            const template = handlebars.compile(templateSource);

            username = user.username;
            
            const emailContent = template({
                username,
                code,
            });

            try {
                await transporter.sendMail({
                    from: process.env.EMAIL_USER,
                    to: user.email,
                    subject: subject,
                    html: emailContent,
                });
                console.log("✅ Email envoyé");
            } catch (error) {
                console.error("❌ Erreur envoi email :", error);
            }
            return res.status(200).send({ twoFactor: 'email', userId: user.id });
        }

        if (user.twoFactorMethod === 'otp') {
                return res.status(200).send({ twoFactor: 'otp', userId: user.id });
        }
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Erreur lors de la connexion' });
    }
};

exports.verify2FA = async (req, res) => {
    const { userId, code } = req.body;
    const user = await User.findByPk(userId);
    if (!user || !user.twoFactorEnabled) {
        return res.status(400).send({ error: '2FA non configurée' });
    }

    if (user.twoFactorMethod === 'email') {
        const entry = emailCodes.get(user.id);
        if (!entry || entry.expires < Date.now() || entry.code !== code) {
        return res.status(400).send({ error: 'Code invalide ou expiré' });
        }
        emailCodes.delete(user.id);
        return sendTokens(res, user);
    }

    if (user.twoFactorMethod === 'otp') {
        speakeasy.totp({ secret: user.twoFactorSecret, encoding: 'base32' })
        const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: code.trim()
        });
        if (!verified) {
        return res.status(400).send({ error: 'Code OTP invalide' });
        }
        return sendTokens(res, user);
    }
}

function sendTokens(res, user) {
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
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).send({ message: 'Connexion réussie', token });
}


exports.verifyEmail = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await User.findOne({ where: { verificationToken: token } });
        if (!user) return res.status(400).send({ error: 'Token invalide ou utilisateur non trouvé' });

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
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
        return res.status(403).send({ error: 'Refresh token manquant' });
    }

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const newtoken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        const newRefreshToken = jwt.sign(
            { id: decoded.id, email: decoded.email, role: decoded.role },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.status(200).send({ token: newtoken });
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


exports.hasrefreshTokenVerif = async (req, res) => {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      return res.status(200).send({ hasRefreshToken: true });
    } else {
      return res.status(200).send({ hasRefreshToken: false });
    }
};