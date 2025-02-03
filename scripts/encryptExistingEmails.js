const User = require('../models/User');
const { encrypt } = require('../utils/cryptoUtils');

async function encryptExistingEmails() {
  try {
    const users = await User.findAll();

    for (const user of users) {
      const encryptedEmail = encrypt(user.email);
      if (user.email !== encryptedEmail) {
        await User.update(
          { email: encryptedEmail },
          { where: { id: user.id } }
        );
        console.log(`✅ Email de ${user.username} chiffré avec succès.`);
      }
    }

    console.log('Migration terminée : tous les emails sont chiffrés.');
  } catch (error) {
    console.error('Erreur lors de la migration des emails :', error);
  }
}

encryptExistingEmails();
