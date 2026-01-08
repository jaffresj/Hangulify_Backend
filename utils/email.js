const nodemailer = require('nodemailer');
require('dotenv').config();

const port = parseInt(process.env.EMAIL_PORT, 10) || 587;
const isSecure = typeof process.env.EMAIL_SECURE !== 'undefined'
  ? process.env.EMAIL_SECURE === 'true'
  : port === 465;

// Par défaut, require valid TLS en production
const tlsRejectUnauthorized = typeof process.env.TLS_REJECT_UNAUTHORIZED !== 'undefined'
  ? process.env.TLS_REJECT_UNAUTHORIZED !== 'false'
  : process.env.NODE_ENV === 'production';

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port,
    secure: isSecure,
    auth: process.env.EMAIL_USER && process.env.EMAIL_PASSWORD ? {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    } : undefined,
    tls: {
        rejectUnauthorized: tlsRejectUnauthorized,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000
});

module.exports = transporter;
