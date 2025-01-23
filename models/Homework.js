const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');

const Homework = db.define('Homework', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: true },
    due_date: { type: DataTypes.DATE, allowNull: true },
    exercise_id: { type: DataTypes.INTEGER, allowNull: true },
    file_path: { type: DataTypes.STRING, allowNull: true },
}, {
    tableName: 'homeworks',
    timestamps: true,
});

Homework.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

module.exports = Homework;
