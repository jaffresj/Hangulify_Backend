const { DataTypes } = require('sequelize');
const db = require('../config/db');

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


module.exports = Course;
