const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Exercise = require('./Exercise');

const ExerciseQuestion = db.define('ExerciseQuestion', {
    exercise_id: { type: DataTypes.INTEGER, allowNull: false },
    question_type: { type: DataTypes.STRING, allowNull: false },
    question_text: { type: DataTypes.TEXT, allowNull: false },
    options: { type: DataTypes.JSON, allowNull: true },
    correct_answers: { type: DataTypes.JSON, allowNull: false },
    question_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'exercise_questions',
    timestamps: false,
});

Exercise.hasMany(ExerciseQuestion, { foreignKey: 'exercise_id', as: 'ExerciseQuestions' });
ExerciseQuestion.belongsTo(Exercise, { foreignKey: 'exercise_id', as: 'exercise' });

module.exports = ExerciseQuestion;
