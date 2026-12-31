const mongoose = require('mongoose');

let cachedConn = null;
let cachedPromise = null;
let legacyIndexesChecked = false;

const connectDB = async () => {
  if (cachedConn && mongoose.connection.readyState === 1) {
    return cachedConn;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI environment variable is not set.');
  }

  if (!cachedPromise) {
    cachedPromise = mongoose.connect(process.env.MONGO_URI, {
      bufferCommands: false,
    }).catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }

  try {
    const conn = await cachedPromise;
    cachedConn = conn;
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    // Drop legacy Firebase indexes if present in collections (once per instance)
    if (!legacyIndexesChecked) {
      legacyIndexesChecked = true;
      const legacyCollections = ['donors', 'admins', 'hospitals'];
      for (const name of legacyCollections) {
        try {
          await conn.connection.db.collection(name).dropIndex('firebaseUid_1');
        } catch {
          // Index does not exist or already dropped
        }
      }
    }

    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    if (!process.env.VERCEL && require.main === module) {
      process.exit(1);
    }
    throw error;
  }
};

module.exports = connectDB;
