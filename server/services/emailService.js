const nodemailer = require('nodemailer');

let transporter = null;
let isEthereal = false;

const initEmailService = async () => {
  if (transporter) return; // Already initialized

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;

  if (SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASSWORD) {
    // Production / Configured SMTP
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT, 10),
      secure: parseInt(SMTP_PORT, 10) === 465, // true for 465, false for other ports
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD
      }
    });
    console.log(`✉️ Email Service initialized with SMTP host: ${SMTP_HOST}`);
  } else {
    // Development / Fallback Ethereal
    try {
      console.warn('⚠️ SMTP credentials missing. Initializing DEVELOPMENT ONLY Ethereal account.');
      const testAccount = await nodemailer.createTestAccount();
      
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      isEthereal = true;
      console.log('✉️ Ethereal Email Service initialized.');
    } catch (err) {
      console.error('❌ Failed to initialize Ethereal email fallback:', err.message);
    }
  }
};

/**
 * Send an email asynchronously. Safely catches errors to prevent crashing the caller.
 * @param {Object} options 
 * @param {String} options.to 
 * @param {String} options.subject 
 * @param {String} options.html 
 */
const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    await initEmailService();
  }

  // If still no transporter (e.g., Ethereal init failed), abort gracefully
  if (!transporter) {
    console.warn('⚠️ Email Service not available. Skipping email to:', to);
    return;
  }

  try {
    const from = process.env.SMTP_FROM || '"SUDS Notifications" <noreply@suds.example.com>';
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html
    });

    if (isEthereal) {
      console.log(`✉️ [DEVELOPMENT ONLY] Email sent: ${info.messageId}`);
      console.log(`🔍 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } else {
      console.log(`✉️ Email successfully sent to ${to}`);
    }
  } catch (error) {
    // Must NOT throw. Log safely to preserve main business transaction.
    console.error(`❌ Failed to send email to ${to}:`, error.message);
  }
};

// Initialize early if possible
initEmailService();

module.exports = {
  sendEmail
};
