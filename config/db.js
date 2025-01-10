const { Sequelize } = require('sequelize');
require('dotenv').config();

// Initialiser Sequelize avec vos paramètres MySQL
const sequelize = new Sequelize(
  process.env.DB_NAME,  // Nom de la base de données
  process.env.DB_USER,  // Utilisateur MySQL
  process.env.DB_PASSWORD,  // Mot de passe MySQL
  {
    host: process.env.DB_HOST,  // Hôte, généralement localhost
    dialect: 'mysql',  // Type de base de données (mysql)
    logging: false,  // Désactiver les logs SQL dans la console
  }
);

// Tester la connexion
sequelize.authenticate()
  .then(() => console.log('Connexion à la base de données réussie'))
  .catch(err => console.error('Erreur de connexion à la base de données:', err));

module.exports = sequelize;
