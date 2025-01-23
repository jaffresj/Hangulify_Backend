const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');

const professorStudent = db.define('professorStudent', {
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
    tableName: 'professor_students',
    timestamps: false, 
});

professorStudent.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });
professorStudent.belongsTo(User, { foreignKey: 'student_id', as: 'Student' });

module.exports = professorStudent;
