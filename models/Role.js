const { DataTypes } = require('sequelize');
const db = require('../config/db');

// Définir le modèle `Role`
const Role = db.define('Role', {
  role: {
    type: DataTypes.STRING(35),
    primaryKey: true,
  },
}, {
  tableName: 'roles',
  timestamps: false, 
});

module.exports = Role;
