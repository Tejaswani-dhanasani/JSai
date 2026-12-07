import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import User from './models/User.js';
import { seedIfEmpty } from './seed.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/janaseva';

async function ensureUserIndexes() {
  let indexes = [];
  try {
    indexes = await User.collection.indexes();
  } catch (error) {
    if (error.codeName !== 'NamespaceNotFound' && error.code !== 26) throw error;
  }

  for (const index of indexes) {
    const singleField = Object.keys(index.key || {}).length === 1;
    const isEmailIndex = singleField && index.key.email === 1;
    const isMobileIndex = singleField && index.key.mobileNumber === 1;
    const emailIndexIsCurrent = index.unique === true && index.sparse === true;
    const mobileIndexIsCurrent = index.unique === true && index.sparse === true;
    if (
      (isEmailIndex && !emailIndexIsCurrent) ||
      (isMobileIndex && !mobileIndexIsCurrent)
    ) {
      await User.collection.dropIndex(index.name);
    }
  }

  await User.createIndexes();
}

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    await ensureUserIndexes();
    await seedIfEmpty();

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`JanaSeva API listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start JanaSeva server:', err.message);
    process.exit(1);
  }
}

startServer();
