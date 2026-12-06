const mongoose = require('mongoose');

// Connect Mongoose to the database configured in the environment.
async function connectDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
}

module.exports = connectDatabase;
