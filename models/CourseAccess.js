const { DataTypes } = require('sequelize');
const db = require('../config/db');
const Course = require('./Course');
const User = require('./User');

const CourseAccess = db.define('CourseAccess', {
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
    tableName: 'course_access',
    timestamps: false,
});

CourseAccess.belongsTo(Course, { foreignKey: 'course_id' });
CourseAccess.belongsTo(User, { foreignKey: 'student_id' });

module.exports = CourseAccess;
