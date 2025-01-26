const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');
const CourseSection = require('./CourseSection');

const Course = db.define('Course', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    professor_username: { type: DataTypes.STRING, allowNull: false },
    is_public: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
    tableName: 'courses',
    timestamps: true, 
});

Course.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });
Course.hasMany(CourseSection, { foreignKey: 'course_id', as: 'sections' });
CourseSection.belongsTo(Course, { foreignKey: 'course_id', as: 'course' })

module.exports = Course;
