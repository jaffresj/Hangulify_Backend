const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');

const ProfessorStudent = db.define('ProfessorStudent', {
    professor_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
    tableName: 'professor_students',
    timestamps: true,
});

ProfessorStudent.belongsTo(User, { foreignKey: 'professor_id', as: 'Professor' });
ProfessorStudent.belongsTo(User, { foreignKey: 'student_id', as: 'Student' });

module.exports = ProfessorStudent;
