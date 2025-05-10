const { DataTypes } = require('sequelize');
const db            = require('../config/db');
const User          = require('./User');

const ChatMessage = db.define('ChatMessage', {
  room_id:     { type: DataTypes.STRING,  allowNull: false },
  sender_id:   { type: DataTypes.INTEGER, allowNull: false },
  content:     { type: DataTypes.TEXT,    allowNull: false, defaultValue: '' },
  attachments: { type: DataTypes.JSON,    allowNull: true,  defaultValue: [] },
  date_sent:   { type: DataTypes.DATE,    defaultValue: DataTypes.NOW },
  date_edited: { type: DataTypes.DATE,    allowNull: true }
}, {
  tableName: 'chat_messages',
  timestamps: false
});

ChatMessage.belongsTo(User, {
  foreignKey: 'sender_id',
  as: 'sender'
});

module.exports = ChatMessage;
