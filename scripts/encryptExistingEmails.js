const User = require('../models/User');

async function encryptExistingEmails() {
  try {
    const users = await User.findAll();

    for (const user of users) {
      try {
        const currentPlain = user.email;
        if (!currentPlain) continue;
        user.email = currentPlain;
        await user.save();
        console.log(`Email de ${user.username} migré avec succès.`);
      } catch (err) {
        console.error(`Échec migration pour ${user.username}:`, err.message || err);
      }
    }

    console.log('Migration terminée : tous les emails sont chiffrés.');
  } catch (error) {
    console.error('Erreur lors de la migration des emails :', error);
  }
}

encryptExistingEmails();
