import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { seedIfEmpty } from './seed.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/janaseva';

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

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
