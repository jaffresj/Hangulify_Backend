const User = require('./models/User');
const Role = require('./models/Role');

User.belongsTo(Role, { foreignKey: 'role', targetKey: 'role' });
Role.hasMany(User, { foreignKey: 'role' });
