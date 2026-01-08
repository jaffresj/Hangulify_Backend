// server.js
console.log("Début du chargement du serveur...");

require('dotenv').config();
require('./scheduler');

console.log("Chargement des modules...");
const fs               = require('fs');
const path             = require('path');
const express          = require('express');
const http             = require('http');
const { Server }       = require('socket.io');
const logger           = require('./logger');
const cors             = require('cors');
const cookieParser     = require('cookie-parser');
const { v4: uuidv4 }   = require('uuid');
const ipBlacklist      = require('./middlewares/ipBlacklist');
const checkBannedWords = require('./middlewares/checkBannedWords');
const jwt              = require('jsonwebtoken');
const Message          = require('./models/ChatMessage');
const User = require('./models/User');
const ChatRoomMember = require('./models/ChatRoomMember');
console.log("Modules chargés.");

// --- Création de l’app Express et du serveur HTTP ---
const app    = express();
const server = http.createServer(app);

// --- Configuration d’Express ---
console.log("Chargement de la configuration de l'application...");

// Dossier uploads (statique)
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(uploadDir));

// Proxies, CORS, parsers
app.set('trust proxy', true);
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? 'https://hangulify.fr'
    : 'http://localhost:8080',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// noindex / nofollow pour les robots
app.use((req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// Logging des requêtes
app.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || uuidv4();
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      message: `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`,
      requestId: req.requestId,
      ip: req.headers['x-forwarded-for'] || req.ip,
      user: req.user?.id || null
    });
  });
  next();
});

// Filtrage de mots bannis et blacklist IP
app.use(checkBannedWords.checkBannedWords);
app.use(ipBlacklist.checkIP);

console.log("Configuration de l'application chargée.");
console.log("Chargement des routes...");
try {
  // --- Montage des routes REST ---
  const authRoutes        = require('./routes/authRoutes');
  const userRoutes        = require('./routes/userRoutes');
  const professorRoutes   = require('./routes/professorRoutes');
  const studentRoutes     = require('./routes/studentRoutes');
  const adminRoutes       = require('./routes/adminRoutes');
  const maintenanceRoutes = require('./routes/maintenanceRoutes');
  const patchNoteRoutes   = require('./routes/patchRoutes');
  const chatRoutes        = require('./routes/chatRoutes');

  app.use('/auth',        authRoutes);
  app.use('/user',        userRoutes);
  app.use('/professor',   professorRoutes);
  app.use('/student',     studentRoutes);
  app.use('/admin',       adminRoutes);
  app.use('/maintenance', maintenanceRoutes);
  app.use('/patchnote',   patchNoteRoutes);
  app.use('/chat',        chatRoutes);
} catch (err) {
  console.error("Erreur lors du chargement des routes :", err);
  logger.error({
    message: `Erreur chargement routes : ${err.message}`,
    stack: err.stack
  });
  process.exit(1);
}

console.log("Routes chargées.");

// Route de base
app.get('/', (req, res) => {
  res.send("AVERTISSEMENT : accès réservé aux utilisateurs autorisés…");
});

// Gestion des erreurs Express
/* eslint-disable-next-line no-unused-vars */
app.use((err, req, res, _next) => {
  logger.error({
    message: `Erreur : ${err.message}`,
    requestId: req.requestId,
    ip: req.headers['x-forwarded-for'] || req.ip,
    stack: err.stack
  });
  res.status(500).send('Erreur serveur');
});

console.log("Configuration de l'application chargée.");

// --- Configuration de Socket.IO sur le même serveur HTTP ---
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? 'https://hangulify.fr'
      : 'http://localhost:8080',
    methods: ['GET','POST'],
    credentials: true
  },
  transports: ['websocket','polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
  allowEIO3: true
});

// Authentification des connexions WebSocket via JWT
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error("Unauthorized"));
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

// Gestion des événements WebSocket
io.on('connection', socket => {
  socket.on('joinRoom', async  ({ roomId, markRead }) => {
    socket.join(roomId);
    socket.roomId = roomId;

    if (markRead) {
      const now = new Date();
      await ChatRoomMember.update(
        { last_read_at: now },
        { where: { room_id: roomId, user_id: socket.user.id } }
      );
      socket.to(roomId).emit('message:read', {
        roomId,
        userId: socket.user.id,
        last_read_at: now.toISOString()
      });
    }
  });

  socket.on('message:new', async ({ roomId, content, attachments }) => {
    try {
      const rId = roomId || socket.roomId;
      if (!rId) {
        throw new Error("roomId manquant");
      }
  
      if (!socket.user?.id) {
        throw new Error("Utilisateur non authentifié");
      }
  
      let atts = [];
      if (attachments) {
        atts = typeof attachments === 'string'
          ? JSON.parse(attachments)
          : attachments;
      }
  
      const created = await Message.create({
        room_id:     rId,
        sender_id:   socket.user.id,
        content,
        attachments: atts
      });
      
      const fullMessage = await Message.findByPk(created.id, {
        include: [{
          model: require('./models/User'),
          as: 'sender',
          attributes: ['id','username']
        }]
      });
  
      io.to(rId).emit('message:new', fullMessage);
    } catch (err) {
      console.error("Erreur dans 'message:new' :", err);
      socket.emit('error', { phase: 'message:new', message: err.message });
    }
  });

  
  socket.on('message:read', async ({ roomId }) => {
      try {
        const now = new Date();
        await require('./models/ChatRoomMember').update(
          { last_read_at: now },
          { where: { room_id: roomId, user_id: socket.user.id } }
        );
        io.to(roomId).emit('message:read', {
          roomId,
          userId:      socket.user.id,
          last_read_at: now
        });
      } catch (err) {
        console.error("Erreur dans 'message:read' :", err);
      }
    });

  socket.on('message:edit', async ({ messageId, newContent }) => {
    try {
      const message = await Message.findByPk(messageId, {
        include: [{ model: User, as: 'sender', attributes: ['id','username'] }]
      });
      if (!message) {
        throw new Error("Message introuvable : " + messageId);
      }
      message.content     = newContent;
      message.date_edited = new Date();
      await message.save();
  
      const payload = message.toJSON();
      io.to(socket.roomId).emit('message:edited', payload);
    } catch (err) {
      console.error("Erreur dans 'message:edit' :", err);
      socket.emit('error', { phase: 'message:edit', message: err.message });
    }
  });
});

// --- Démarrage du serveur HTTP et WebSocket ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
  if (process.env.NODE_ENV === 'production') {
    const transporter = require('./utils/email');
    const TEST_EMAIL  = process.env.TEST_EMAIL;
    const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER || `no-reply@${process.env.EMAIL_HOST || 'localhost'}`;
    if (TEST_EMAIL) {
      transporter.sendMail({
        from: `"Hangulify Test" <${fromAddress}>`,
        to: TEST_EMAIL,
        subject: 'Test SMTP démarrage',
        text: 'Test d’envoi de mail au démarrage de Hangulify.'
      }).catch(err => console.error('Échec mail test :', err));
    } else {
      console.warn('TEST_EMAIL non défini : test SMTP ignoré');
    }
  }
});
