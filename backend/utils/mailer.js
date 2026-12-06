const nodemailer = require('nodemailer');

let transporter;

// Set up the SMTP connection the first time an email is sent.
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT || 587),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
}

// Send a one-time verification code to the user.
async function sendOtpEmail(email, otp) {
  await getTransporter().sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'verify your code',
    text: `Your verification code is ${otp}. It expires in ${process.env.OTP_EXPIRES_MINUTES || 5} minutes. If you did not request this, you can ignore this email.`,
  });
}

module.exports = { sendOtpEmail };
