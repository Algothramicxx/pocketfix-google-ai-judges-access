import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  ScrollView, 
  ActivityIndicator,
  TouchableWithoutFeedback,
  Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows } from '../theme/tokens';
import { useAuthStore } from '../store/authStore';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { navigationRef } from '../navigation/navigationRef';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.78;

interface DrawerContextType {
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const DrawerContext = createContext<DrawerContextType | undefined>(undefined);

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) throw new Error('useDrawer must be used within a DrawerProvider');
  return context;
}

export default function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, role, logout } = useAuthStore();

  const [profileData, setProfileData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Animation values
  const animValue = useRef(new Animated.Value(0)).current;

  const openDrawer = () => {
    setIsOpen(true);
    Animated.timing(animValue, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeDrawer = () => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setIsOpen(false));
  };

  // Fetch Firestore details when drawer is opened
  useEffect(() => {
    if (!isOpen || !user?.uid || !role) return;
    setLoadingProfile(true);
    const fetchDoc = async () => {
      try {
        const docRef = doc(db, role === 'customer' ? 'customers' : 'providers', user.uid);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setProfileData(snap.data());
        } else {
          setProfileData(user);
        }
      } catch (e) {
        console.warn(e);
        setProfileData(user);
      } finally {
        setLoadingProfile(false);
      }
    };
    fetchDoc();
  }, [isOpen, user, role]);

  const handleNavigate = (screenName: string, params?: any) => {
    closeDrawer();
    setTimeout(() => {
      if ((navigationRef as any).isReady()) {
        (navigationRef as any).navigate(screenName, params);
      }
    }, 280);
  };

  const handleLogout = () => {
    closeDrawer();
    setTimeout(() => {
      Alert.alert("Logout", "Are you sure you want to end your current PocketFix session?", [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: () => logout() }
      ]);
    }, 280);
  };

  // Compute interpolation values for animated styles
  const translateX = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-DRAWER_WIDTH, 0],
  });

  const backdropOpacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.5],
  });

  const insets = useSafeAreaInsets();

  return (
    <DrawerContext.Provider value={{ isOpen, openDrawer, closeDrawer }}>
      <View style={{ flex: 1 }}>
        {children}

        {isOpen && (
          <View style={StyleSheet.absoluteFill}>
            {/* Backdrop overlay */}
            <TouchableWithoutFeedback onPress={closeDrawer}>
              <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
            </TouchableWithoutFeedback>

            {/* Slide-out Drawer Panel */}
            <Animated.View style={[styles.drawerPanel, { transform: [{ translateX }], width: DRAWER_WIDTH }]}>
              <View style={[styles.drawerHeader, { paddingTop: insets.top + Spacing.lg }]}>
                {loadingProfile ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <View style={styles.userInfoRow}>
                    <View style={styles.avatarWrap}>
                      <Text style={{ fontSize: 24 }}>
                        {role === 'customer' ? '👤' : '🛠️'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                        <Text style={styles.userName} numberOfLines={1}>
                          {profileData?.name || user?.name || 'Guest User'}
                        </Text>
                        {role === 'provider' && (
                          <View style={styles.badgeVerified}>
                            <Text style={styles.badgeText}>✓ Verified</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.userEmail} numberOfLines={1}>
                        {profileData?.email || user?.email || 'no-email@pocketfix.com'}
                      </Text>
                      <View style={styles.roleTag}>
                        <Text style={styles.roleTagText}>
                          {role === 'customer' ? '✦ Service Client' : '⚡ Professional Specialist'}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
                
                <TouchableOpacity onPress={closeDrawer} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView 
                style={styles.drawerScroll} 
                contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}
                showsVerticalScrollIndicator={false}
              >
                {role === 'customer' ? (
                  <>
                    {/* CUSTOMER GROUP 1: ACCOUNT */}
                    <Text style={styles.sectionHeader}>Account</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('ProfileTab')}>
                      <Text style={styles.menuIcon}>👤</Text>
                      <Text style={styles.menuLabel}>My Profile</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('BillingAddress')}>
                      <Text style={styles.menuIcon}>📍</Text>
                      <Text style={styles.menuLabel}>Saved Addresses</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('BillingAddress')}>
                      <Text style={styles.menuIcon}>💳</Text>
                      <Text style={styles.menuLabel}>Billing & Payments</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('BookingsTab')}>
                      <Text style={styles.menuIcon}>📅</Text>
                      <Text style={styles.menuLabel}>Booking History</Text>
                    </TouchableOpacity>

                    {/* CUSTOMER GROUP 2: SUPPORT */}
                    <Text style={styles.sectionHeader}>Support</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Dispute')}>
                      <Text style={styles.menuIcon}>⚖️</Text>
                      <Text style={styles.menuLabel}>Dispute Center</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('HelpSupport')}>
                      <Text style={styles.menuIcon}>🙋</Text>
                      <Text style={styles.menuLabel}>Help & Support</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('PrivacyPolicy')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={styles.menuLabel}>Privacy Policy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('TermsConditions')}>
                      <Text style={styles.menuIcon}>📜</Text>
                      <Text style={styles.menuLabel}>Terms & Conditions</Text>
                    </TouchableOpacity>

                    {/* CUSTOMER GROUP 3: APP SETTINGS */}
                    <Text style={styles.sectionHeader}>App</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Settings')}>
                      <Text style={styles.menuIcon}>⚙️</Text>
                      <Text style={styles.menuLabel}>Settings</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Language')}>
                      <Text style={styles.menuIcon}>🌐</Text>
                      <Text style={styles.menuLabel}>Language</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Theme')}>
                      <Text style={styles.menuIcon}>🎨</Text>
                      <Text style={styles.menuLabel}>Theme</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {/* PROVIDER GROUP 1: BUSINESS */}
                    <Text style={styles.sectionHeader}>Business</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('ProfileTab')}>
                      <Text style={styles.menuIcon}>👤</Text>
                      <Text style={styles.menuLabel}>Provider Profile</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('ServicesPricing')}>
                      <Text style={styles.menuIcon}>🏷️</Text>
                      <Text style={styles.menuLabel}>Services & Pricing</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('ServiceRadius')}>
                      <Text style={styles.menuIcon}>📍</Text>
                      <Text style={styles.menuLabel}>Service Radius</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Documents')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={styles.menuLabel}>Documents & Status</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 2: WORK */}
                    <Text style={styles.sectionHeader}>Work & Analytics</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('JobsTab')}>
                      <Text style={styles.menuIcon}>📅</Text>
                      <Text style={styles.menuLabel}>Job History</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('EarningsTab')}>
                      <Text style={styles.menuIcon}>💰</Text>
                      <Text style={styles.menuLabel}>Earnings Report</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Reviews')}>
                      <Text style={styles.menuIcon}>⭐</Text>
                      <Text style={styles.menuLabel}>Customer Reviews</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('NotificationsTab')}>
                      <Text style={styles.menuIcon}>⚖️</Text>
                      <Text style={styles.menuLabel}>Alerts & Disputes</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 3: SUPPORT */}
                    <Text style={styles.sectionHeader}>Support</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('HelpSupport')}>
                      <Text style={styles.menuIcon}>🙋</Text>
                      <Text style={styles.menuLabel}>Help & Support</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('PrivacyPolicy')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={styles.menuLabel}>Privacy Policy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('TermsConditions')}>
                      <Text style={styles.menuIcon}>📜</Text>
                      <Text style={styles.menuLabel}>Terms & Conditions</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 4: APP */}
                    <Text style={styles.sectionHeader}>App</Text>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Settings')}>
                      <Text style={styles.menuIcon}>⚙️</Text>
                      <Text style={styles.menuLabel}>Settings</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Language')}>
                      <Text style={styles.menuIcon}>🌐</Text>
                      <Text style={styles.menuLabel}>Language</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('Theme')}>
                      <Text style={styles.menuIcon}>🎨</Text>
                      <Text style={styles.menuLabel}>Theme</Text>
                    </TouchableOpacity>
                  </>
                )}

                <View style={styles.drawerDivider} />

                {/* Logout row */}
                <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
                  <Text style={styles.logoutIcon}>🚪</Text>
                  <Text style={styles.logoutLabel}>Logout Session</Text>
                </TouchableOpacity>
              </ScrollView>
            </Animated.View>
          </View>
        )}
      </View>
    </DrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  drawerPanel: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFF',
    borderTopRightRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    ...Shadows.md,
    elevation: 16,
  },
  drawerHeader: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  userName: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.text,
  },
  userEmail: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 1,
  },
  roleTag: {
    backgroundColor: Colors.primaryBg,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  roleTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.primary,
  },
  badgeVerified: {
    backgroundColor: '#DEF7EC',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.success,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  closeBtnText: {
    fontSize: 18,
    color: Colors.textMuted,
    fontWeight: '700',
  },
  drawerScroll: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.textMuted,
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  menuIcon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
  },
  menuLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: Spacing.xl,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  logoutIcon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
  },
  logoutLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.error,
  },
});
