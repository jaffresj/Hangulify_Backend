const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Course = require('./Course');

const CourseSection = db.define('CourseSection', {
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    section_type: { type: DataTypes.ENUM('text', 'file'), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: true }, // Si section_type = 'text'
    file_path: { type: DataTypes.STRING, allowNull: true }, // Si section_type = 'file'
    file_type: { type: DataTypes.ENUM('audio', 'document'), allowNull: true }, // Type de fichier
    section_order: { type: DataTypes.INTEGER, allowNull: false }, // Ordre dans le cours
}, {
    tableName: 'course_sections',
    timestamps: true,
});

Course.hasMany(CourseSection, { foreignKey: 'course_id' });
CourseSection.belongsTo(Course, { foreignKey: 'course_id' });

module.exports = CourseSection;
