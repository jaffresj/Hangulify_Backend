const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Homework = require('./Homework');
const User = require('./User');
const ExerciseQuestion = require('./ExerciseQuestion');

const ExerciseAnswer = db.define('ExerciseAnswer', {
    homework_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    question_id: { type: DataTypes.INTEGER, allowNull: false },
    answer: { type: DataTypes.JSON, allowNull: false },
}, {
    tableName: 'exercise_answers',
    timestamps: false,
});

ExerciseAnswer.belongsTo(Homework, { foreignKey: 'homework_id' });
ExerciseAnswer.belongsTo(User, { foreignKey: 'student_id', as: 'student' });
ExerciseAnswer.belongsTo(ExerciseQuestion, { foreignKey: 'question_id' });

module.exports = ExerciseAnswer;
