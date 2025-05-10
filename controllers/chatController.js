const ChatRoom       = require('../models/ChatRoom');
const ChatRoomMember = require('../models/ChatRoomMember');
const ChatMessage    = require('../models/ChatMessage');
const User           = require('../models/User');

const path = require('path');
const fs = require('fs');
const Op = require('sequelize').Op;
const Sequelize = require('sequelize');


exports.listRooms = async (req, res) => {
  try {
    const userId = req.user.id;

    const memberships = await ChatRoomMember.findAll({
      where: { user_id: userId },
      attributes: ['room_id','last_read_at']
    });
    const roomIds = memberships.map(m => m.room_id);
    if (!roomIds.length) return res.json([]);

    const lastReadMap = memberships.reduce((acc, m) => {
      acc[m.room_id] = m.last_read_at;
      return acc;
    }, {});

    const rooms = await ChatRoom.findAll({
      where: { id: roomIds },
      include: [{
        model: ChatRoomMember,
        as: 'roomMembers',
        include: [{ model: User, as: 'user', attributes: ['id','username'] }]
      }]
    });

    const counts = await Promise.all(rooms.map(room => {
      const where = {
        room_id: room.id,
        sender_id: { [Op.ne]: userId }
      };
      const lastRead = lastReadMap[room.id];
      if (lastRead) {
        where.date_sent = { [Op.gt]: lastRead };
      }
      return ChatMessage.count({ where });
    }));

    const formatted = rooms.map((room, idx) => {
      if (!room.is_group) {
        const other = room.roomMembers.find(m => m.user.id !== userId);
        if (other) room.name = other.user.username;
      }
      const otherMember = room.roomMembers.find(m => m.user.id !== userId);
      return {
        id:            room.id,
        name:          room.name,
        is_group:      room.is_group,
        roomMembers:   room.roomMembers,
        unreadCount:   counts[idx] || 0,
        otherLastRead: otherMember?.last_read_at || null
      };
    });

    res.json(formatted);

  } catch(err) {
    console.error(err);
    res.status(500).json({ error: 'Impossible de lister les rooms' });
  }
};


exports.createRoom = async (req, res) => {
  const { memberIds = [] } = req.body;
  const otherId = memberIds[0];
  try {
    if (!otherId) {
      return res.status(400).json({ error: 'Vous devez choisir un utilisateur.' });
    }

    const privates = await ChatRoomMember.findAll({
      where: { user_id: { [Op.in]: [req.user.id, otherId] } },
      attributes: ['room_id'],
      group: ['room_id'],
      having: Sequelize.literal('COUNT(user_id) = 2')
    });
    if (privates.length) {
      const existing = await ChatRoom.findByPk(privates[0].room_id, {
        include: [{ model: ChatRoomMember, as: 'roomMembers', include: [{ model: User, as: 'user', attributes: ['id','username'] }] }]
      });
      return res.status(200).json(existing);
    }

    const otherUser = await User.findByPk(otherId);
    const room = await ChatRoom.create({ name: otherUser.username, is_group: false });

    await ChatRoomMember.create({ room_id: room.id, user_id: req.user.id,   is_admin: false });
    await ChatRoomMember.create({ room_id: room.id, user_id: otherId,        is_admin: false });

    const full = await ChatRoom.findByPk(room.id, {
      include: [{ model: ChatRoomMember, as: 'roomMembers', include: [{ model: User, as: 'user', attributes: ['id','username'] }] }]
    });
    res.status(201).json(full);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Création de room impossible' });
  }
};


exports.getHistory = async (req, res) => {
    const { roomId } = req.params;
    const limit      = parseInt(req.query.limit) || 20;
    try {
      const where = { room_id: roomId }
      if (req.query.before) {
        where.date_sent = { [Op.lt]: new Date(req.query.before) }
      }
      const msgs = await ChatMessage.findAll({
        where,
        include: [{ model: User, as:'sender', attributes:['id','username'] }],
        order: [['date_sent','DESC']],
        limit
      })
      
      res.json(msgs.reverse())
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Impossible de charger l’historique' });
    }
};


exports.uploadFile = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Aucun fichier reçu' });
  }

  const chatDir = path.join(__dirname, '../uploads/chat');
  if (!fs.existsSync(chatDir)) {
    fs.mkdirSync(chatDir, { recursive: true });
  }

  const tempPath = req.file.path;
  const destPath = path.join(chatDir, req.file.filename);
  fs.renameSync(tempPath, destPath);

  const url = `/uploads/chat/${req.file.filename}`;

  res.status(201).json({
    url,
    originalName: req.file.originalname,
    mimetype:     req.file.mimetype
  });
};
