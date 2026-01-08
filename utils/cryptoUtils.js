const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

if (!process.env.CRYPTO_SECRET) {
    throw new Error('CRYPTO_SECRET est requis dans les variables d\'environnement');
}

if (!process.env.CRYPTO_KDF_SALT) {
    throw new Error('CRYPTO_KDF_SALT est requis dans les variables d\'environnement');
}

if (!process.env.CRYPTO_HMAC_KEY) {
    throw new Error('CRYPTO_HMAC_KEY est requis dans les variables d\'environnement');
}

const KDF_SALT = process.env.CRYPTO_KDF_SALT;
const KEY = crypto.scryptSync(process.env.CRYPTO_SECRET, KDF_SALT, 32);

const HMAC_KEY = process.env.CRYPTO_HMAC_KEY;

function encrypt(text) {
    if (typeof text !== 'string') throw new TypeError('encrypt attend une chaîne de caractères');
    if (text.startsWith('ENC:')) throw new Error('la valeur semble déjà chiffrée');

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

    const encrypted = Buffer.concat([
        cipher.update(text, 'utf8'),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return `ENC:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(encryptedText) {
    if (encryptedText == null) return encryptedText;
    if (!encryptedText.startsWith('ENC:')) return encryptedText;

    const [, ivHex, authTagHex, dataHex] = encryptedText.split(':');

    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const data = Buffer.from(dataHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
        decipher.update(data),
        decipher.final()
    ]);

    return decrypted.toString('utf8');
}

function hmacLookup(text) {
    if (typeof text !== 'string') throw new TypeError('hmacLookup attend une chaîne de caractères');
    return crypto.createHmac('sha256', HMAC_KEY).update(text).digest('hex');
}

module.exports = { encrypt, decrypt, hmacLookup };
