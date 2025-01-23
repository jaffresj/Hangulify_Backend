const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Exercise = require('./Exercise');

const ExerciseQuestion = db.define('ExerciseQuestion', {
    exercise_id: { type: DataTypes.INTEGER, allowNull: false },
    question_type: { type: DataTypes.ENUM('multiple_choice', 'fill_in_blank'), allowNull: false },
    question_text: { type: DataTypes.TEXT, allowNull: false },
    options: { type: DataTypes.JSON, allowNull: true },
    correct_answers: { type: DataTypes.JSON, allowNull: false },
}, {
    tableName: 'exercise_questions',
    timestamps: true,
});

ExerciseQuestion.belongsTo(Exercise, { foreignKey: 'exercise_id' });
Exercise.hasMany(ExerciseQuestion, { foreignKey: 'exercise_id' });

module.exports = ExerciseQuestion;
