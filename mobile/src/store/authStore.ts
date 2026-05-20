import { create } from 'zustand';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export type Role = 'customer' | 'provider' | null;

export interface UserProfile {
  uid: string;
  phone: string;
  name: string;
  email?: string;
  role: Role;
  onboardingCompleted: boolean;
  profileCompleted: boolean;
  otpVerified?: boolean;
  preferredLanguage?: 'en' | 'ur' | 'roman';
  createdAt?: any;
  updatedAt?: any;
}

interface AuthState {
  user: UserProfile | null;
  role: Role;
  authLoading: boolean;
  isMockAuth: boolean;
  // Actions
  login: (user: UserProfile) => void;
  logout: () => void;
  setRole: (role: Role) => void;
  setOnboardingCompleted: () => void;
  setProfileCompleted: () => void;
  setOtpVerified: () => void;
  setPreferredLanguage: (lang: 'en' | 'ur' | 'roman') => void;
  setAuthLoading: (val: boolean) => void;
  // Firestore helpers
  createUserDoc: (uid: string, data: Partial<UserProfile>) => Promise<void>;
  updateUserDoc: (uid: string, data: Partial<UserProfile>) => Promise<void>;
  createCustomerProfile: (uid: string, data: any) => Promise<void>;
  createProviderProfile: (uid: string, data: any) => Promise<void>;
  fetchUserProfile: (uid: string) => Promise<UserProfile | null>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  role: null,
  authLoading: false,
  isMockAuth: true,

  login: (user) => set({ user, role: user.role }),
  logout: () => set({ user: null, role: null }),
  setRole: (role) =>
    set((state) => ({
      role,
      user: state.user ? { ...state.user, role } : null,
    })),
  setOnboardingCompleted: () =>
    set((state) => ({
      user: state.user ? { ...state.user, onboardingCompleted: true } : null,
    })),
  setProfileCompleted: () =>
    set((state) => ({
      user: state.user ? { ...state.user, profileCompleted: true } : null,
    })),
  setOtpVerified: () =>
    set((state) => ({
      user: state.user ? { ...state.user, otpVerified: true } : null,
    })),
  setPreferredLanguage: (lang) =>
    set((state) => ({
      user: state.user ? { ...state.user, preferredLanguage: lang } : null,
    })),
  setAuthLoading: (val) => set({ authLoading: val }),

  createUserDoc: async (uid, data) => {
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('[Firestore] createUserDoc failed (likely no perms in demo mode):', e);
    }
  },

  updateUserDoc: async (uid, data) => {
    try {
      await setDoc(
        doc(db, 'users', uid),
        { ...data, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      console.warn('[Firestore] updateUserDoc failed:', e);
    }
  },

  createCustomerProfile: async (uid, data) => {
    try {
      await setDoc(doc(db, 'customers', uid), {
        userId: uid,
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('[Firestore] createCustomerProfile failed:', e);
    }
  },

  createProviderProfile: async (uid, data) => {
    try {
      await setDoc(
        doc(db, 'providers', uid),
        {
          userId: uid,
          ...data,
          rating: 5.0,
          onTimeScore: 1.0,
          cancellationRate: 0.0,
          reviewsCount: 0,
          isOnline: true,
          availabilityStatus: 'available',
          _synthetic: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (e) {
      console.warn('[Firestore] createProviderProfile failed:', e);
    }
  },

  fetchUserProfile: async (uid: string): Promise<UserProfile | null> => {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) return snap.data() as UserProfile;
    } catch (e) {
      console.warn('[Firestore] fetchUserProfile failed:', e);
    }
    return null;
  },
}));
