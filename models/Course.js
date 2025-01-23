const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');

const Course = db.define('Course', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    professor_username: { type: DataTypes.STRING, allowNull: false },
    is_public: { type: DataTypes.BOOLEAN, defaultValue: false },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'courses',
    timestamps: false,
});

Course.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });


module.exports = Course;
