import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

admin.initializeApp();

const db = getFirestore('pocketfix');

async function run() {
  console.log('Listing all collections in pocketfix:');
  const collections = await db.listCollections();
  for (const collection of collections) {
    console.log(`Collection ID: ${collection.id}`);
  }
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
