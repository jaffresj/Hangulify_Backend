const { DataTypes } = require('sequelize');
const db = require('../config/db');
const ChatRoom = require('./ChatRoom');
const User     = require('./User');

const ChatRoomMember = db.define('ChatRoomMember', {
  room_id:   { type: DataTypes.INTEGER, allowNull: false, references: { model: ChatRoom, key: 'id' } },
  user_id:   { type: DataTypes.INTEGER, allowNull: false, references: { model: User, key: 'id' } },
  last_read_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'chat_room_members',
  timestamps: false
});

ChatRoom.belongsToMany(User,   { through: ChatRoomMember, foreignKey: 'room_id',    as: 'members' });
User    .belongsToMany(ChatRoom, { through: ChatRoomMember, foreignKey: 'user_id',    as: 'rooms' });
ChatRoom.hasMany(ChatRoomMember, { foreignKey: 'room_id',    as: 'roomMembers' });
ChatRoomMember.belongsTo(User,   { foreignKey: 'user_id',    as: 'user' });
ChatRoomMember.belongsTo(ChatRoom,{ foreignKey: 'room_id',    as: 'room' });

module.exports = ChatRoomMember;
