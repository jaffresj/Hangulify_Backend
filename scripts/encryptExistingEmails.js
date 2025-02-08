const User = require('../models/User');
const { encrypt } = require('../utils/cryptoUtils');

async function encryptExistingEmails() {
  try {
    const users = await User.findAll();

    for (const user of users) {
      if (!user.email.startsWith('ENC:')) {  // Vérifier si déjà chiffré
        const encryptedEmail = encrypt(user.email);
        await User.update(
          { email: encryptedEmail },
          { where: { id: user.id } }
        );
        console.log(`✅ Email de ${user.username} chiffré avec succès.`);
      } else {
        console.log(`⚠️ Email de ${user.username} déjà chiffré, aucune action.`);
      }
    }

    console.log('✅ Migration terminée : tous les emails sont chiffrés.');
  } catch (error) {
    console.error('❌ Erreur lors de la migration des emails :', error);
  }
}

// Exécuter la migration
encryptExistingEmails();
