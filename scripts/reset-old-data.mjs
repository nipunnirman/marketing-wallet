// Deletes the data of the OLD version of the app (the "projects" collection).
// Saves a copy in backups/ first, and asks before deleting. New data is not touched.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in .env or .env.local');
  await mongoose.connect(process.env.MONGODB_URI);
  const old = mongoose.connection.db.collection('projects');
  const docs = await old.find().toArray();
  if (!docs.length) return console.log('No old data found. Nothing to delete.');

  // Never touch records that were not made by this app
  const mine = docs.filter((d) => ['posts', 'videos', 'expenses', 'payments'].every((k) => Array.isArray(d[k])));
  if (mine.length !== docs.length) {
    throw new Error(`"projects" also has ${docs.length - mine.length} record(s) that are not from this app. Nothing was deleted.`);
  }

  console.log(`Old projects in database "${mongoose.connection.db.databaseName}":`);
  for (const d of docs) {
    console.log(`  - ${d.name}: ${d.posts.length} posts, ${d.videos.length} videos, ${d.expenses.length} expenses, ${d.payments.length} payments`);
  }

  fs.mkdirSync('backups', { recursive: true });
  const file = path.join('backups', `old-projects-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(file, JSON.stringify(docs, null, 2));
  console.log(`\nBackup saved: ${file}`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Delete these ${docs.length} old project(s) from the database? Type DELETE to continue: `);
  rl.close();
  if (answer.trim() !== 'DELETE') return console.log('Cancelled. Nothing was deleted.');

  const { deletedCount } = await old.deleteMany({ _id: { $in: docs.map((d) => d._id) } });
  console.log(`Deleted ${deletedCount} old project(s).`);
}

try {
  await main();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
