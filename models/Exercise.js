const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');

const Exercise = db.define('Exercise', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    is_public: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
    tableName: 'exercises',
    timestamps: true,
});

Exercise.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

module.exports = Exercise;
