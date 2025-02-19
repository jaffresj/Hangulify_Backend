const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');
const Exercise = require('./Exercise');

const Homework = db.define('Homework', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: true },
    due_date: { type: DataTypes.DATE, allowNull: true },
    exercise_id: { type: DataTypes.INTEGER, allowNull: true },
    file_path: { type: DataTypes.STRING, allowNull: true },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'homeworks',
    timestamps: false,
});

Homework.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });
Homework.belongsTo(User, { foreignKey: 'student_id', as: 'student' });
Homework.belongsTo(Exercise, { foreignKey: 'exercise_id', as: 'exercise' });

module.exports = Homework;
