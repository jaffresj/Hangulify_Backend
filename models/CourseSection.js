const { DataTypes } = require('sequelize');
const db = require('../config/db');

const CourseSection = db.define('CourseSection', {
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    section_order: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: true }, // Titre de la section (facultatif)
    content: { type: DataTypes.TEXT, allowNull: true }, // Texte (facultatif)
    file_path: { type: DataTypes.STRING, allowNull: true }, // Fichier (facultatif)
    file_type: { type: DataTypes.ENUM('audio', 'image', 'document'), allowNull: true }, // Type de fichier
    section_type: { type: DataTypes.ENUM('title', 'text', 'file'), allowNull: false }, // Type de la section
}, {
    tableName: 'course_sections',
    timestamps: false,
});

module.exports = CourseSection;
