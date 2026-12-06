require('dotenv').config();
const app = require('./app');
const connectDatabase = require('./config/db');

const requiredEnvironment = ['MONGO_URI', 'JWT_SECRET', 'EMAIL_USER', 'EMAIL_PASS'];
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key]);

if (missingEnvironment.length > 0) {
  console.error(`Missing required environment variables: ${missingEnvironment.join(', ')}`);
  process.exit(1);
}

// Connect to the database before starting the server.
async function connectToDatabase() {
  try {
    await connectDatabase();
    console.log('Connected to MongoDB.');
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
}
const otpLifetime = Number(process.env.OTP_EXPIRES_MINUTES || 5);
if (!Number.isFinite(otpLifetime) || otpLifetime < 1 || otpLifetime > 60) {
  console.error('OTP_EXPIRES_MINUTES must be between 1 and 60.');
  process.exit(1);
}

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be a valid TCP port.');
  process.exit(1);
}

// Connect to MongoDB before accepting API requests.
async function startServer() {
  await connectDatabase();
  app.listen(port, () => {
    console.log(`E-commerce API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start the API:', error);
  process.exit(1);
});
