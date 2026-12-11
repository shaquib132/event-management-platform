const nodemailer = require('nodemailer');

// EMAIL_MODE controls what happens after a registration:
//   'ethereal' -> fake inbox for local testing, preview URL printed in the console (default locally)
//   'smtp'     -> real SMTP server (used automatically when SMTP_HOST is set)
//   'off'      -> no email at all (use this for the hosted demo)
const getEmailMode = () => process.env.EMAIL_MODE || (process.env.SMTP_HOST ? 'smtp' : 'ethereal');
const isEmailEnabled = () => getEmailMode() !== 'off';

// Short timeouts so a blocked/slow mail server can never hang the app.
const timeouts = { connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000 };

let transporterPromise = null;

const getTransporter = () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (getEmailMode() === 'smtp') {
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          ...timeouts,
        });
      }
      const account = await nodemailer.createTestAccount();
      console.log('Using Ethereal test email account:', account.user);
      return nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
        ...timeouts,
      });
    })();
  }
  return transporterPromise;
};

const sendEmail = async ({ to, subject, html }) => {
  if (!isEmailEnabled()) return null;
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Event Platform <no-reply@eventplatform.test>',
    to,
    subject,
    html,
  });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log('Email preview URL:', preview);
  return info;
};

module.exports = { sendEmail, isEmailEnabled };
