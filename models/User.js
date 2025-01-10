const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Role = require('./Role');

// Définir le modèle `User`
const User = db.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
  },
  username: {
    type: DataTypes.STRING(45),
    allowNull: false,
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  role: {
    type: DataTypes.STRING(35),
    allowNull: false,
  },
  verificationToken: {
    type: DataTypes.STRING,
    allowNull: true, // Ce champ sera nul après vérification
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'users',
  timestamps: false, // Pas de `createdAt` ni `updatedAt` automatiques
});

// Ajouter la relation avec Role
User.belongsTo(Role, { foreignKey: 'role', targetKey: 'role' });

module.exports = User;
