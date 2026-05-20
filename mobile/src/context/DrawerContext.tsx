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
import { useTranslation } from 'react-i18next';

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
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';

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
      Alert.alert(
        t('drawer.logoutTitle') || "Logout",
        t('drawer.logoutConfirm') || "Are you sure you want to end your current PocketFix session?",
        [
          { text: t('common.cancel') || "Cancel", style: "cancel" },
          { text: t('drawer.logoutTitle') || "Logout", style: "destructive", onPress: () => logout() }
        ]
      );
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
              <View style={[styles.drawerHeader, { paddingTop: insets.top + Spacing.lg }, isUrdu && { flexDirection: 'row-reverse' }]}>
                {loadingProfile ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <View style={[styles.userInfoRow, isUrdu && { flexDirection: 'row-reverse' }]}>
                    <View style={styles.avatarWrap}>
                      <Text style={{ fontSize: 24 }}>
                        {role === 'customer' ? '👤' : '🛠️'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: Spacing.xs }}>
                        <Text style={[styles.userName, isUrdu && { textAlign: 'right' }]} numberOfLines={1}>
                          {profileData?.name || user?.name || t('drawer.guestUser')}
                        </Text>
                        {role === 'provider' && (
                          <View style={styles.badgeVerified}>
                            <Text style={styles.badgeText}>{t('drawer.verifiedTag')}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.userEmail, isUrdu && { textAlign: 'right' }]} numberOfLines={1}>
                        {profileData?.email || user?.email || 'no-email@pocketfix.com'}
                      </Text>
                      <View style={[styles.roleTag, isUrdu && { alignSelf: 'flex-end' }]}>
                        <Text style={styles.roleTagText}>
                          {role === 'customer' ? t('drawer.serviceClient') : t('drawer.specialist')}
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
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.account')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Profile')}>
                      <Text style={styles.menuIcon}>👤</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.myProfile')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('BillingAddress')}>
                      <Text style={styles.menuIcon}>📍</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.savedAddresses')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('BillingAddress')}>
                      <Text style={styles.menuIcon}>💳</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.billingPayments')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('BookingsTab')}>
                      <Text style={styles.menuIcon}>📅</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.bookingHistory')}</Text>
                    </TouchableOpacity>

                    {/* CUSTOMER GROUP: AI FIX & COMMUNITY */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.aiFixCommunity', 'AI Fix & Community')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('AIFixTab')}>
                      <Text style={styles.menuIcon}>🔧</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.aiFixAssistant', 'AI Fix Assistant')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('MyFixes')}>
                      <Text style={styles.menuIcon}>🛠️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.myFixes', 'My Fixes History')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('CommunityFeed')}>
                      <Text style={styles.menuIcon}>👥</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.community', 'Community Feed')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Leaderboard')}>
                      <Text style={styles.menuIcon}>🏆</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.leaderboard', 'Leaderboard')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Traces')}>
                      <Text style={styles.menuIcon}>⚡</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.aiLogs', 'AI Logs')}</Text>
                    </TouchableOpacity>

                    {/* CUSTOMER GROUP 2: SUPPORT */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.support')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Dispute')}>
                      <Text style={styles.menuIcon}>⚖️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.disputeCenter')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('HelpSupport')}>
                      <Text style={styles.menuIcon}>🙋</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.helpSupport')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('PrivacyPolicy')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.privacyPolicy')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('TermsConditions')}>
                      <Text style={styles.menuIcon}>📜</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.termsConditions')}</Text>
                    </TouchableOpacity>

                    {/* CUSTOMER GROUP 3: APP SETTINGS */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.app')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Settings')}>
                      <Text style={styles.menuIcon}>⚙️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.settings')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Language')}>
                      <Text style={styles.menuIcon}>🌐</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.language')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Theme')}>
                      <Text style={styles.menuIcon}>🎨</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.theme')}</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {/* PROVIDER GROUP 1: BUSINESS */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.business')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Profile')}>
                      <Text style={styles.menuIcon}>👤</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.providerProfile')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('ServicesPricing')}>
                      <Text style={styles.menuIcon}>🏷️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.servicesPricing')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('ServiceRadius')}>
                      <Text style={styles.menuIcon}>📍</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.serviceRadius')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Documents')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.documentsStatus')}</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 2: WORK */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.workAnalytics')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('JobsTab')}>
                      <Text style={styles.menuIcon}>📅</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.jobHistory')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('EarningsTab')}>
                      <Text style={styles.menuIcon}>💰</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.earningsReport')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Reviews')}>
                      <Text style={styles.menuIcon}>⭐</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.customerReviews')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Notifications')}>
                      <Text style={styles.menuIcon}>⚖️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.alertsDisputes')}</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 3: SUPPORT */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.support')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('HelpSupport')}>
                      <Text style={styles.menuIcon}>🙋</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.helpSupport')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('PrivacyPolicy')}>
                      <Text style={styles.menuIcon}>🛡️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.privacyPolicy')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('TermsConditions')}>
                      <Text style={styles.menuIcon}>📜</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.termsConditions')}</Text>
                    </TouchableOpacity>

                    {/* PROVIDER GROUP 4: APP */}
                    <Text style={[styles.sectionHeader, isUrdu && { textAlign: 'right' }]}>{t('drawer.groups.app')}</Text>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Settings')}>
                      <Text style={styles.menuIcon}>⚙️</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.settings')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Language')}>
                      <Text style={styles.menuIcon}>🌐</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.language')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.menuItem, isUrdu && { flexDirection: 'row-reverse' }]} onPress={() => handleNavigate('Theme')}>
                      <Text style={styles.menuIcon}>🎨</Text>
                      <Text style={[styles.menuLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.menu.theme')}</Text>
                    </TouchableOpacity>
                  </>
                )}

                <View style={styles.drawerDivider} />

                {/* Logout row */}
                <TouchableOpacity style={[styles.logoutRow, isUrdu && { flexDirection: 'row-reverse' }]} onPress={handleLogout}>
                  <Text style={styles.logoutIcon}>🚪</Text>
                  <Text style={[styles.logoutLabel, isUrdu && { textAlign: 'right' }]}>{t('drawer.logoutSession')}</Text>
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
