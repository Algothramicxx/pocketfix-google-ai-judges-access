import { collection, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const PROVIDERS = [
  {
    uid: 'p_1', name: 'CoolAir AC Services',
    skills: ['ac_repair'], baseRate: 1500, rating: 4.9, reviewsCount: 120,
    onTimeScore: 0.98, cancellationRate: 0.01,
    location: { lat: 24.815, lng: 67.050 },
    isOnline: true,
  },
  {
    uid: 'p_2', name: 'Karachi Cooling Experts',
    skills: ['ac_repair', 'electrical'], baseRate: 1200, rating: 4.7, reviewsCount: 85,
    onTimeScore: 0.95, cancellationRate: 0.02,
    location: { lat: 24.820, lng: 67.055 },
    isOnline: true,
  },
  {
    uid: 'p_3', name: 'Reliable Plumbers',
    skills: ['plumbing'], baseRate: 1000, rating: 4.5, reviewsCount: 45,
    onTimeScore: 0.85, cancellationRate: 0.05,
    location: { lat: 24.822, lng: 67.051 },
    isOnline: true,
  },
  {
    uid: 'p_4', name: 'Bright Spark Electricians',
    skills: ['electrical'], baseRate: 800, rating: 4.8, reviewsCount: 200,
    onTimeScore: 0.99, cancellationRate: 0.01,
    location: { lat: 24.810, lng: 67.060 },
    isOnline: true,
  },
  {
    uid: 'p_5', name: 'FreshNest Cleaning',
    skills: ['cleaning'], baseRate: 2000, rating: 4.2, reviewsCount: 12,
    onTimeScore: 0.90, cancellationRate: 0.10,
    location: { lat: 24.830, lng: 67.070 },
    isOnline: true,
  },
  {
    uid: 'p_6', name: 'GlamHome Beauticians',
    skills: ['beautician'], baseRate: 2500, rating: 4.9, reviewsCount: 140,
    onTimeScore: 0.97, cancellationRate: 0.02,
    location: { lat: 24.812, lng: 67.048 },
    isOnline: true,
  },
  {
    uid: 'p_7', name: 'Karachi Home Tutors',
    skills: ['tutor'], baseRate: 1800, rating: 4.8, reviewsCount: 65,
    onTimeScore: 0.96, cancellationRate: 0.03,
    location: { lat: 24.818, lng: 67.052 },
    isOnline: true,
  },
  {
    uid: 'p_8', name: 'QuickFix Mechanics',
    skills: ['mechanic'], baseRate: 1200, rating: 4.6, reviewsCount: 90,
    onTimeScore: 0.94, cancellationRate: 0.04,
    location: { lat: 24.825, lng: 67.058 },
    isOnline: true,
  },
  {
    uid: 'p_9', name: 'ApplianceCare Experts',
    skills: ['appliance_repair'], baseRate: 1500, rating: 4.7, reviewsCount: 77,
    onTimeScore: 0.93, cancellationRate: 0.03,
    location: { lat: 24.816, lng: 67.062 },
    isOnline: true,
  },
  {
    uid: 'p_10', name: 'WoodCraft Carpenters',
    skills: ['carpentry'], baseRate: 1100, rating: 4.5, reviewsCount: 38,
    onTimeScore: 0.88, cancellationRate: 0.06,
    location: { lat: 24.828, lng: 67.042 },
    isOnline: true,
  },
  {
    uid: 'p_11', name: 'PaintPro Home Services',
    skills: ['painting'], baseRate: 2000, rating: 4.8, reviewsCount: 52,
    onTimeScore: 0.95, cancellationRate: 0.02,
    location: { lat: 24.823, lng: 67.068 },
    isOnline: true,
  },
  {
    uid: 'p_12', name: 'SuperNet WiFi Specialists',
    skills: ['wifi_internet'], baseRate: 1000, rating: 4.6, reviewsCount: 29,
    onTimeScore: 0.92, cancellationRate: 0.04,
    location: { lat: 24.811, lng: 67.049 },
    isOnline: true,
  },
  {
    uid: 'p_13', name: 'Urban Pest Control',
    skills: ['pest_control'], baseRate: 3000, rating: 4.9, reviewsCount: 88,
    onTimeScore: 0.98, cancellationRate: 0.01,
    location: { lat: 24.819, lng: 67.057 },
    isOnline: true,
  },
  {
    uid: 'p_14', name: 'Spotless Laundry Service',
    skills: ['laundry'], baseRate: 500, rating: 4.4, reviewsCount: 19,
    onTimeScore: 0.87, cancellationRate: 0.05,
    location: { lat: 24.827, lng: 67.054 },
    isOnline: true,
  },
  {
    uid: 'p_15', name: 'SafeRide Drivers',
    skills: ['driver'], baseRate: 2000, rating: 4.8, reviewsCount: 61,
    onTimeScore: 0.97, cancellationRate: 0.02,
    location: { lat: 24.814, lng: 67.056 },
    isOnline: true,
  },
  {
    uid: 'p_16', name: 'MobileFix Techs',
    skills: ['mobile_repair'], baseRate: 1500, rating: 4.7, reviewsCount: 104,
    onTimeScore: 0.96, cancellationRate: 0.03,
    location: { lat: 24.821, lng: 67.047 },
    isOnline: true,
  }
];

export async function seedProvidersIfNeeded() {
  try {
    const q = await getDocs(collection(db, 'providers'));
    if (q.empty) {
      console.log('[SEEDER] No providers found in Firestore. Seeding starting...');
      for (const p of PROVIDERS) {
        const ref = doc(db, 'providers', p.uid);
        await setDoc(ref, {
          ...p,
          _synthetic: true,
          createdAt: new Date().toISOString(),
        });
      }
      console.log('[SEEDER] Successfully seeded 16 providers.');
    } else {
      console.log('[SEEDER] Providers already exist in Firestore.');
    }
  } catch (error) {
    console.error('[SEEDER] Seeding failed:', error);
  }
}
