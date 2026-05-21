import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize firebase admin
admin.initializeApp();

const db = getFirestore('pocketfix');
const uid = 'HKRROpJRNMMfRx1NxCxAMsoLoT83';

async function deleteQueryBatch(query: admin.firestore.Query, resolve: () => void) {
  const snapshot = await query.get();

  const batchSize = snapshot.size;
  if (batchSize === 0) {
    // When there are no documents left, we are done
    resolve();
    return;
  }

  // Delete documents in a batch
  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();

  // Recurse on the next process tick, to avoid
  // exploding the stack.
  process.nextTick(() => {
    deleteQueryBatch(query, resolve);
  });
}

async function deleteCollection(collectionPath: string) {
  const collectionRef = db.collection(collectionPath);
  const query = collectionRef.limit(50);

  return new Promise<void>((resolve, reject) => {
    deleteQueryBatch(query, resolve).catch(reject);
  });
}

async function run() {
  console.log(`Starting database purge for customer user UID: ${uid}`);

  // 1. Delete bookings & bookingChats
  console.log('Searching for bookings...');
  const bookingsSnap = await db.collection('bookings').where('customerId', '==', uid).get();
  console.log(`Found ${bookingsSnap.size} bookings.`);

  for (const doc of bookingsSnap.docs) {
    const bookingId = doc.id;
    console.log(`Deleting booking: ${bookingId}`);
    
    // Delete bookings/{bookingId}/messages subcollection
    await deleteCollection(`bookings/${bookingId}/messages`);
    
    // Delete bookingChats/{bookingId}/messages subcollection and main doc
    await deleteCollection(`bookingChats/${bookingId}/messages`);
    await db.collection('bookingChats').doc(bookingId).delete();
    
    // Delete booking doc itself
    await doc.ref.delete();
  }

  // 2. Delete aiConversations
  console.log('Deleting aiConversations...');
  await deleteCollection(`aiConversations/${uid}/messages`);
  await db.collection('aiConversations').doc(uid).delete();

  // 3. Delete repairSessions
  console.log('Searching for repairSessions...');
  const repairSnap1 = await db.collection('repairSessions').where('customerId', '==', uid).get();
  const repairSnap2 = await db.collection('repairSessions').where('userId', '==', uid).get();
  const repairDocs = [...repairSnap1.docs, ...repairSnap2.docs];
  console.log(`Found ${repairDocs.length} repairSessions.`);

  for (const doc of repairDocs) {
    const sessionId = doc.id;
    console.log(`Deleting repairSession: ${sessionId}`);
    await deleteCollection(`repairSessions/${sessionId}/steps`);
    await doc.ref.delete();
  }

  // 4. Delete disputes
  console.log('Searching for disputes...');
  const disputesSnap = await db.collection('disputes').where('customerId', '==', uid).get();
  console.log(`Found ${disputesSnap.size} disputes.`);
  for (const doc of disputesSnap.docs) {
    console.log(`Deleting dispute: ${doc.id}`);
    await doc.ref.delete();
  }

  // 5. Delete reviews
  console.log('Searching for reviews...');
  const reviewsSnap = await db.collection('reviews').where('customerId', '==', uid).get();
  console.log(`Found ${reviewsSnap.size} reviews.`);
  for (const doc of reviewsSnap.docs) {
    console.log(`Deleting review: ${doc.id}`);
    await doc.ref.delete();
  }

  // 6. Delete notifications
  console.log('Searching for notifications...');
  const notifSnap = await db.collection('notifications').where('userId', '==', uid).get();
  console.log(`Found ${notifSnap.size} notifications.`);
  for (const doc of notifSnap.docs) {
    await doc.ref.delete();
  }

  // 7. Delete userPoints doc
  console.log('Deleting userPoints document...');
  await db.collection('userPoints').doc(uid).delete();

  console.log('Database purge for user completed successfully!');
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
