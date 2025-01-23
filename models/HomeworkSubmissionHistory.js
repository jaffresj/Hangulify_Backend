const { DataTypes } = require('sequelize');
const db = require('../config/db');
const HomeworkSubmission = require('./HomeworkSubmission');
const Homework = require('./Homework');
const User = require('./User');

const HomeworkSubmissionHistory = db.define('HomeworkSubmissionHistory', {
    submission_id: { type: DataTypes.INTEGER, allowNull: false },
    homework_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    file_path: { type: DataTypes.STRING, allowNull: true },
    audio_path: { type: DataTypes.STRING, allowNull: true },
}, {
    tableName: 'homework_submission_history',
    timestamps: true,
});

HomeworkSubmissionHistory.belongsTo(HomeworkSubmission, { foreignKey: 'submission_id' });
HomeworkSubmissionHistory.belongsTo(Homework, { foreignKey: 'homework_id' });
HomeworkSubmissionHistory.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

module.exports = HomeworkSubmissionHistory;
