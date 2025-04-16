const { DataTypes } = require('sequelize');
const db = require('../config/db');
const PatchNote = require('./PatchNote');

const PatchComment = db.define('PatchComment', {
  id:      { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  patchId: { 
    type: DataTypes.INTEGER,
    references: { model: PatchNote, key: 'id' },
    onDelete: 'CASCADE'
  },
  author:  { type: DataTypes.STRING, allowNull: false },
  message: { type: DataTypes.TEXT,   allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'patch_comments',
  timestamps: false
});

PatchNote.hasMany(PatchComment, { foreignKey: 'patchId', as: 'comments' });
PatchComment.belongsTo(PatchNote, { foreignKey: 'patchId' });

module.exports = PatchComment;
