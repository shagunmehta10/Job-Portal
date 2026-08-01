// utils/sendEmail.js
// Thin wrapper around nodemailer. If no SMTP credentials are configured
// (the default for local dev), it logs the email to the console instead of
// failing — so "Forgot Password" and status-change notifications still work
// end-to-end without needing a real mail provider hooked up yet.

const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    return null; // no SMTP configured — caller falls back to console logging
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

/**
 * Send an email, or log it to the console if SMTP isn't configured.
 * @param {{ to: string, subject: string, html: string, text?: string }} options
 */
async function sendEmail({ to, subject, html, text }) {
  const t = getTransporter();

  if (!t) {
    console.log('\n--- EMAIL (SMTP not configured — logging instead) ---');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text || html.replace(/<[^>]+>/g, ' '));
    console.log('--- end email ---\n');
    return { logged: true };
  }

  return t.sendMail({
    from: process.env.EMAIL_FROM || '"WorkBoard" <no-reply@workboard.dev>',
    to,
    subject,
    html,
    text,
  });
}

module.exports = sendEmail;
