const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');
const Homework = require('./Homework');

const HomeworkSubmission = db.define('HomeworkSubmission', {
    homework_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    file_path: { type: DataTypes.STRING, allowNull: true },
    audio_path: { type: DataTypes.STRING, allowNull: true },
    comment: { type: DataTypes.TEXT, allowNull: true },
}, {
    tableName: 'homework_submissions',
    timestamps: false,
});

HomeworkSubmission.belongsTo(Homework, { foreignKey: 'homework_id' });
HomeworkSubmission.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

module.exports = HomeworkSubmission;
