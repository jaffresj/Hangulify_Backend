console.log("Début du chargement du serveur...");

require('dotenv').config();
require('./scheduler');

console.log("Chargement des modules...");
const express = require('express');
const logger = require('./logger');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const ipBlacklist = require('./middlewares/ipBlacklist');
const checkBannedWords = require('./middlewares/checkBannedWords');
console.log("Modules chargés.");

// routes imports
console.log("Chargement des routes...");
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const professorRoutes = require('./routes/professorRoutes');
const studentRoutes = require('./routes/studentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const patchNoteRoutes = require('./routes/patchRoutes');
console.log("Routes chargées.");

const app = express();

console.log("Chargement de la configuration de l'application...");
// Création du dossier uploads si nécessaire
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Trust proxy si derrière Nginx ou autre proxy
app.set('trust proxy', true);

// Configuration CORS (prod ou dev)
const corsOptions = {
    origin: process.env.NODE_ENV === 'production' ? 'https://hangulify.fr' : 'http://localhost:8080',
    credentials: true,
};
app.use(cors(corsOptions));

// Middlewares généraux
app.use(express.json());
app.use(cookieParser());

app.use((req, res, next) => {
    res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
});

// Fichiers statiques
app.use("/uploads", express.static(uploadDir));

// Middleware pour enrichir et logger les requêtes
app.use((req, res, next) => {
    req.requestId = req.headers['x-request-id'] || uuidv4();
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        const ip = req.headers['x-forwarded-for'] || req.ip;
        logger.info({
            message: `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`,
            requestId: req.requestId,
            ip: ip,
            user: req.user ? req.user.id : null,
        });
    });
    next();
});

app.use(checkBannedWords.checkBannedWords);
app.use(ipBlacklist.checkIP);

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/professor', professorRoutes);
app.use('/student', studentRoutes);
app.use('/admin', adminRoutes);
app.use('/maintenance', maintenanceRoutes);
app.use('/patchnote', patchNoteRoutes);

// Route de base
app.get('/', (req, res) => {
    res.send("AVERTISSEMENT : Cet accès est réservé exclusivement aux utilisateurs autorisés. Toute tentative d'accès non autorisée ou utilisation abusive de cette API constitue une violation des droits applicables et pourra faire l'objet de poursuites judiciaires conformément aux lois en vigueur.");
});

// Gestion des erreurs
app.use((err, req, res, next) => {
    const ip = req.headers['x-forwarded-for'] || req.ip;
    logger.error({
        message: `Erreur : ${err.message}`,
        requestId: req.requestId,
        ip: ip,
        stack: err.stack
    });
    res.status(500).send('Erreur serveur');
});
console.log("Configuration de l'application chargée.");

// Démarrage du serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);

    if (process.env.NODE_ENV === 'production') {
        const transporter = require('./utils/email');
        const TEST_EMAIL = process.env.TEST_EMAIL;

        transporter.sendMail({
            from: `"Hangulify Test" <${process.env.EMAIL_HOST}>`,
            to: TEST_EMAIL,
            subject: '✅ Test SMTP au démarrage',
            text: 'Ceci est un test d’envoi de mail automatique depuis le serveur Hangulify.',
        }).then(info => {
            console.log('📨 Email de test envoyé :', info.response);
        }).catch(err => {
            console.error('❌ Échec de l’envoi du mail de test :', err);
        });
    }
});
