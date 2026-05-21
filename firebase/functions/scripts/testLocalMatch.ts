process.env.GCLOUD_PROJECT = 'aiseekho-fbeb1';
import * as admin from 'firebase-admin';
import { findMatchingProviders } from '../src/index';

// Initialize with the correct project ID
if (admin.apps.length === 0) {
  admin.initializeApp({
    projectId: 'aiseekho-fbeb1'
  });
}

async function run() {
  console.log('=== TESTING PROVIDER MATCHING FOR ac_repair IN KARACHI ===');
  
  // Test booking from Karachi DHA center coordinates
  const matches = await findMatchingProviders({
    intent: { service: 'ac_repair', urgency: false },
    lat: 24.815,
    lng: 67.050,
    radiusKm: 15
  });

  console.log(`\nFound ${matches.length} matching providers:`);
  matches.forEach((m, i) => {
    console.log(`\n[Rank ${i + 1}] ID: ${m.id}`);
    console.log(`Name: ${m.name}`);
    console.log(`Score: ${m.score}`);
    console.log(`Distance: ${m.distance}`);
    console.log(`Reason: ${m.reason}`);
    console.log(`Why Text: \n${m.whyText}`);
  });
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
