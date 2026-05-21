import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize firebase admin
admin.initializeApp();

const db = getFirestore('pocketfix');
const email = 'pankaj.kmalhi@gmail.com';

async function run() {
  console.log(`Searching for email: ${email} across all collections...`);
  
  const collections = ['customers', 'providers', 'users'];
  for (const collName of collections) {
    const snap = await db.collection(collName).where('email', '==', email).get();
    if (!snap.empty) {
      snap.forEach(doc => {
        console.log(`FOUND in [${collName}]! Doc ID: ${doc.id}`);
        console.log('Data:', JSON.stringify(doc.data(), null, 2));
      });
    }
  }

  // Also print all documents in users collection to see if they use different fields
  console.log('\nAll documents in "users" collection:');
  const usersSnap = await db.collection('users').get();
  usersSnap.forEach(doc => {
    console.log(`User ID: ${doc.id}`);
    console.log('Data:', JSON.stringify(doc.data(), null, 2));
  });
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
