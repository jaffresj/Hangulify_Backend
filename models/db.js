const User = require('./models/User');
const Role = require('./models/Role');

// Relation clé étrangère
User.belongsTo(Role, { foreignKey: 'role', targetKey: 'role' });
Role.hasMany(User, { foreignKey: 'role' });
