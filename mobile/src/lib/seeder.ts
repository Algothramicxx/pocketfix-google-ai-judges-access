import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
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
  },
  {
    uid: 'p_17', name: 'Karachi Fine Painters',
    skills: ['painting'], baseRate: 1800, rating: 4.6, reviewsCount: 34,
    onTimeScore: 0.94, cancellationRate: 0.03,
    location: { lat: 24.813, lng: 67.061 },
    isOnline: true,
  },
  {
    uid: 'p_18', name: 'Master Woodworking & Decor',
    skills: ['carpentry'], baseRate: 1400, rating: 4.7, reviewsCount: 42,
    onTimeScore: 0.91, cancellationRate: 0.04,
    location: { lat: 24.829, lng: 67.049 },
    isOnline: true,
  },
  {
    uid: 'p_19', name: 'OptiFiber Router Repair',
    skills: ['wifi_internet'], baseRate: 900, rating: 4.5, reviewsCount: 22,
    onTimeScore: 0.89, cancellationRate: 0.05,
    location: { lat: 24.817, lng: 67.043 },
    isOnline: true,
  },
  {
    uid: 'p_20', name: 'Eco-Friendly Fumigation',
    skills: ['pest_control'], baseRate: 2800, rating: 4.8, reviewsCount: 56,
    onTimeScore: 0.96, cancellationRate: 0.02,
    location: { lat: 24.826, lng: 67.065 },
    isOnline: true,
  },
  {
    uid: 'p_21', name: 'Express Dry Cleaners',
    skills: ['laundry'], baseRate: 600, rating: 4.3, reviewsCount: 15,
    onTimeScore: 0.88, cancellationRate: 0.04,
    location: { lat: 24.824, lng: 67.059 },
    isOnline: true,
  },
  {
    uid: 'p_22', name: 'Professional Chauffeur Service',
    skills: ['driver'], baseRate: 2200, rating: 4.9, reviewsCount: 73,
    onTimeScore: 0.99, cancellationRate: 0.01,
    location: { lat: 24.811, lng: 67.053 },
    isOnline: true,
  },
  {
    uid: 'p_23', name: 'SmartFix Mobile Lab',
    skills: ['mobile_repair'], baseRate: 1300, rating: 4.6, reviewsCount: 81,
    onTimeScore: 0.93, cancellationRate: 0.03,
    location: { lat: 24.823, lng: 67.044 },
    isOnline: true,
  },
  {
    uid: 'p_24', name: 'DHA Aircon & Compressor',
    skills: ['ac_repair'], baseRate: 1600, rating: 4.8, reviewsCount: 95,
    onTimeScore: 0.97, cancellationRate: 0.02,
    location: { lat: 24.818, lng: 67.046 },
    isOnline: true,
  },
  {
    uid: 'p_25', name: 'Speedy Drain Plumbers',
    skills: ['plumbing'], baseRate: 1100, rating: 4.6, reviewsCount: 50,
    onTimeScore: 0.92, cancellationRate: 0.03,
    location: { lat: 24.821, lng: 67.052 },
    isOnline: true,
  },
  {
    uid: 'p_26', name: 'Voltage Control Electricians',
    skills: ['electrical'], baseRate: 900, rating: 4.7, reviewsCount: 112,
    onTimeScore: 0.95, cancellationRate: 0.02,
    location: { lat: 24.814, lng: 67.064 },
    isOnline: true,
  },
  {
    uid: 'p_27', name: 'Spotless Home Maids',
    skills: ['cleaning'], baseRate: 1800, rating: 4.4, reviewsCount: 25,
    onTimeScore: 0.91, cancellationRate: 0.07,
    location: { lat: 24.832, lng: 67.062 },
    isOnline: true,
  },
  {
    uid: 'p_28', name: 'Bridal Glow Makeup Artists',
    skills: ['beautician'], baseRate: 3000, rating: 4.9, reviewsCount: 155,
    onTimeScore: 0.98, cancellationRate: 0.01,
    location: { lat: 24.809, lng: 67.051 },
    isOnline: true,
  },
  {
    uid: 'p_29', name: 'Apex Physics & Math Academy',
    skills: ['tutor'], baseRate: 2000, rating: 4.9, reviewsCount: 80,
    onTimeScore: 0.98, cancellationRate: 0.01,
    location: { lat: 24.816, lng: 67.054 },
    isOnline: true,
  },
  {
    uid: 'p_30', name: 'Precision Auto Tune-up',
    skills: ['mechanic'], baseRate: 1500, rating: 4.7, reviewsCount: 68,
    onTimeScore: 0.95, cancellationRate: 0.03,
    location: { lat: 24.827, lng: 67.060 },
    isOnline: true,
  }
];

export async function seedProvidersIfNeeded() {
  try {
    console.log('[SEEDER] Checking and seeding missing providers...');
    let seededCount = 0;
    for (const p of PROVIDERS) {
      const ref = doc(db, 'providers', p.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...p,
          _synthetic: true,
          createdAt: new Date().toISOString(),
        });
        seededCount++;
      }
    }
    if (seededCount > 0) {
      console.log(`[SEEDER] Successfully seeded ${seededCount} new providers.`);
    } else {
      console.log('[SEEDER] All providers are already seeded.');
    }
  } catch (error) {
    console.error('[SEEDER] Seeding failed:', error);
  }
}
