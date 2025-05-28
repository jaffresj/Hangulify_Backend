const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Role = require('./Role');
const { encrypt, decrypt } = require('../utils/cryptoUtils');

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
    set(value) {
      this.setDataValue('email', encrypt(value));
    },
    get() {
      const encrypted = this.getDataValue('email');
      return encrypted ? decrypt(encrypted) : null;
    }
  },
  username: {
    type: DataTypes.STRING(45),
    allowNull: false,
    unique: true,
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
    allowNull: true,
  },
  isApproved: { 
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  password_reset_token: { 
    type: DataTypes.STRING, 
    allowNull: true 
  },
  token_expiry: { 
    type: DataTypes.DATE, 
    allowNull: true 
  },
  isSuspended: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  lang: {
    type: DataTypes.STRING(2),
    allowNull: false,
    defaultValue: 'en',
  },

  twoFactorMethod: {
    type: DataTypes.ENUM('none', 'email', 'otp'),
    allowNull: false,
    defaultValue: 'none',
  },
  twoFactorSecret: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  twoFactorEnabled: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  }

}, {
  tableName: 'users',
  timestamps: false,
});

User.belongsTo(Role, { foreignKey: 'role', targetKey: 'role' });

module.exports = User;