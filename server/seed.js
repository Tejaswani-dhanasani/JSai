import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Scheme from './models/Scheme.js';
import Stat from './models/Stat.js';
import { schemesData } from './data/schemesData.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/janaseva';

export async function seedIfEmpty() {
  await Scheme.bulkWrite(
    schemesData.map((scheme) => ({
      updateOne: {
        filter: { name: scheme.name },
        update: { $setOnInsert: scheme },
        upsert: true,
      },
    }))
  );
  const schemesWithMultipleLinks = schemesData.filter((scheme) => scheme.officialLinks);
  for (const scheme of schemesWithMultipleLinks) {
    await Scheme.updateOne(
      { name: scheme.name },
      { $set: { officialLinks: scheme.officialLinks } }
    );
  }
  const existingStat = await Stat.findOne({ key: 'global' });
  if (!existingStat) {
    await Stat.create({ key: 'global', questionsAnswered: 0 });
  }
}

async function runSeed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Scheme.deleteMany({});
    const inserted = await Scheme.insertMany(schemesData);
    console.log(`Successfully seeded ${inserted.length} schemes.`);

    await Stat.findOneAndUpdate(
      { key: 'global' },
      { $setOnInsert: { key: 'global', questionsAnswered: 0 } },
      { upsert: true, new: true }
    );
    console.log('Verified global stats document.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

// Execute only when run directly (`node seed.js`)
const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  runSeed();
}
