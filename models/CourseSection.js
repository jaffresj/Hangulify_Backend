const { DataTypes } = require('sequelize');
const db = require('../config/db');

const CourseSection = db.define('CourseSection', {
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    section_order: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: true },
    content: { type: DataTypes.TEXT, allowNull: true },
    file_path: { type: DataTypes.STRING, allowNull: true },
    file_type: { type: DataTypes.ENUM('audio', 'image', 'document'), allowNull: true },
    youtube_url:  { type: DataTypes.STRING, allowNull: true },
    section_type: { type: DataTypes.ENUM('title','text','file','youtube'), allowNull: false },
}, {
    tableName: 'course_sections',
    timestamps: false,
});

module.exports = CourseSection;
