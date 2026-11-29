import mongoose from 'mongoose';
import { connectDb } from './db.js';
import { seedPilotData } from './services/pilotSeed.js';

async function seed() {
  await connectDb();
  const result = await seedPilotData();
  if (!result.seeded) {
    console.log('Already seeded.');
  } else {
    console.log('Seeded the University of Ghana pilot.');
  }
  console.log(`Admin:    ${result.accounts.admin.email} / ${result.accounts.admin.password}`);
  console.log(`HOD:      ${result.accounts.hod.email} / ${result.accounts.hod.password}`);
  console.log(`Lecturer: ${result.accounts.lecturer.email} / ${result.accounts.lecturer.password}`);
  console.log(`Students: ${result.accounts.students.emails.join(', ')} / ${result.accounts.students.password}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
