// models/PatchNote.js
const { DataTypes } = require('sequelize');
const db = require('../config/db');

const PatchNote = db.define('PatchNote', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  version: {
    type: DataTypes.STRING, 
    allowNull: false,
    validate: { is: /^\d+\.\d+\.\d+$/ } 
  },
  title:        { type: DataTypes.STRING, allowNull: false },
  description:  { type: DataTypes.TEXT,   allowNull: false },
  status: {
    type: DataTypes.ENUM('future','in-progress','released','delayed'),
    allowNull: false,
    defaultValue: 'future'
  },
  planned_start:   { type: DataTypes.DATE, allowNull: true },
  planned_end:     { type: DataTypes.DATE, allowNull: true },
  release_date:    { type: DataTypes.DATE, allowNull: true },
  progress:        { type: DataTypes.INTEGER, defaultValue: 0 },
  created_at:      { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at:      { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'patch_notes',
  timestamps: false
});

module.exports = PatchNote;
