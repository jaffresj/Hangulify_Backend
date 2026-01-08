const sequelize = require('../config/db');
const User = require('../models/User');

async function addColumnIfMissing() {
  try {
    const [results] = await sequelize.query("SHOW COLUMNS FROM users LIKE 'email_lookup'");
    if (results.length === 0) {
      console.log("Ajout de la colonne 'email_lookup' à la table 'users'...");
      await sequelize.query("ALTER TABLE users ADD COLUMN email_lookup VARCHAR(64) NULL UNIQUE");
      console.log('Colonne ajoutée.');
    } else {
      console.log("La colonne 'email_lookup' existe déjà.");
    }

    const users = await User.findAll();
    console.log(`Trouvé(s) ${users.length} utilisateur(s), remplissage des valeurs de recherche...`);

    for (const user of users) {
      try {
        const plain = user.email;
        if (!plain) continue;
        user.email = plain;
        await user.save();
      } catch (err) {
        console.error(`Échec de la migration pour l'utilisateur ${user.id} :`, err.message || err);
      }
    }

    console.log("Remplissage de 'email_lookup' terminé.");
    process.exit(0);
  } catch (err) {
    console.error('La migration a échoué :', err);
    process.exit(1);
  }
}

addColumnIfMissing();
