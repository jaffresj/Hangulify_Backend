const { DataTypes } = require('sequelize');
const db = require('../config/db');

const ChatRoom = db.define('ChatRoom', {
  name:     { type: DataTypes.STRING, allowNull: false }
}, {
  tableName: 'chat_rooms',
  timestamps: true
});

module.exports = ChatRoom;
