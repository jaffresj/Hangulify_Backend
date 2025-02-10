const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Exercise = require('./Exercise');

const CourseSection = db.define('CourseSection', {
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    section_order: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: true },
    content: { type: DataTypes.TEXT, allowNull: true },
    file_path: { type: DataTypes.STRING, allowNull: true },
    file_type: { type: DataTypes.ENUM('audio', 'image', 'document'), allowNull: true },
    section_type: { type: DataTypes.ENUM('title', 'text', 'file', 'exercise'), allowNull: false },
}, {
    tableName: 'course_sections',
    timestamps: false,
});

CourseSection.belongsTo(Exercise, { foreignKey: 'exercise_id', as: 'exercises' });

module.exports = CourseSection;
