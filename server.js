require('dotenv').config();
require('./scheduler');

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const cookieParser = require('cookie-parser'); // Importer cookie-parser
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const professorRoutes = require('./routes/professorRoutes');
const studentRoutes = require('./routes/studentRoutes');

const app = express();

// Middleware
app.use(bodyParser.json());
app.use(cors({ credentials: true, origin: 'http://localhost:3000' })); // Autoriser les cookies pour le frontend
app.use(cookieParser());

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/professor', professorRoutes);
app.use('/student', studentRoutes);

// Server launch
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
