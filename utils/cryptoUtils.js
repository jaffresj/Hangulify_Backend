const crypto = require('crypto');

const secretKey = process.env.CRYPTO_SECRET;
const iv = process.env.CRYPTO_IV;

function encrypt(text) {
    if (text.startsWith('ENC:')) return text;

    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(secretKey), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `ENC:${encrypted}`;
}

function decrypt(encryptedText) {
    if (!encryptedText.startsWith('ENC:')) {
        return encryptedText;
    }

    const textWithoutPrefix = encryptedText.replace('ENC:', '');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(secretKey), iv);
    let decrypted = decipher.update(textWithoutPrefix, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}

module.exports = { encrypt, decrypt };
