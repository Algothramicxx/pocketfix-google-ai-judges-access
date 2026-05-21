import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

admin.initializeApp({
  projectId: 'aiseekho-fbeb1'
});

const db = getFirestore('pocketfix');
const email = 'pannkajk2003@gmail.com';

async function run() {
  console.log(`=== SEARCHING FOR email: ${email} ===`);
  
  const collections = ['customers', 'providers', 'users'];
  for (const collName of collections) {
    const snap = await db.collection(collName).where('email', '==', email).get();
    if (!snap.empty) {
      console.log(`\nFound in collection: ${collName}`);
      snap.forEach(doc => {
        console.log(`Doc ID: ${doc.id}`);
        console.log('Data:', JSON.stringify(doc.data(), null, 2));
      });
    } else {
      console.log(`Not found in collection: ${collName}`);
    }
  }
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
