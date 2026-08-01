// db.js
// Bridges the Node/Express server to the MongoDB database using Mongoose.

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/job-portal';
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
    // Exit process only in local development, avoid crashing Vercel module load
    if (!process.env.VERCEL) {
      process.exit(1);
    }
  }
};

module.exports = connectDB;

