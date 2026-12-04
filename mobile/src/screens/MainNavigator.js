import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Animated,
  Easing,
  Modal,
  Pressable,
  Image,
  BackHandler,
  Dimensions,
  TextInput,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { NavigationProvider } from '../context/NavigationContext';
import { getAdminStats, adminLogin } from '../services/api';
import {
  AnimatedScaleButton,
  VitalPulseDot,
  ClinicalCrossIcon,
  CompactMenuList
} from '../components/MedicalUI';

import OverviewScreen from './OverviewScreen';
import AppointmentsScreen from './AppointmentsScreen';
import MessagesScreen from './MessagesScreen';
import ReviewsScreen from './ReviewsScreen';
import ChatLogsScreen from './ChatLogsScreen';
import ContentScreen from './ContentScreen';
import SettingsScreen from './SettingsScreen';
import ActivityScreen from './ActivityScreen';

const doctorAvatar = require('../../assets/doctor.jpg');
const HALF_SCREEN_OFFSET = Math.ceil(Dimensions.get('window').width * 0.55);

// Exact menu order: 1. CMS, 2. Bot Logs, 3. Visits, 4. Inbox, 5. Reviews, 6. Activity History, 7. Settings (+ Logout at bottom)
// Overview is accessible by tapping the compact doctor profile header and always remains the root/last page
const MENU_ITEMS = [
  {
    key: 'content',
    label: 'CMS',
    icon: '📝'
  },
  {
    key: 'chatlogs',
    label: 'Bot Logs',
    icon: '🤖'
  },
  {
    key: 'appointments',
    label: 'Visits',
    icon: '📅',
    badgeKey: 'pendingAppointments'
  },
  {
    key: 'messages',
    label: 'Inbox',
    icon: '✉️',
    badgeKey: 'unreadMessages'
  },
  {
    key: 'reviews',
    label: 'Reviews',
    icon: '⭐'
  },
  {
    key: 'activity',
    label: 'Activity History',
    icon: '📋'
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: '⚙️'
  }
];

export default function MainNavigator() {
  const { theme } = useTheme();
  const { logout } = useAuth();

  // History stack always anchored with 'overview' as the root / last page
  const [historyStack, setHistoryStack] = useState([{ tab: 'overview', fromMenu: false }]);
  const historyStackRef = useRef([{ tab: 'overview', fromMenu: false }]);
  const activeTab = historyStack[historyStack.length - 1]?.tab || 'overview';

  const [counts, setCounts] = useState({
    pendingAppointments: 0,
    unreadMessages: 0
  });

  // Flag to automatically trigger appointment modal if user tapped quick action
  const [openNewAppointmentModal, setOpenNewAppointmentModal] = useState(false);
  const [menuResetSeq, setMenuResetSeq] = useState(0);

  // Double-Authentication Logout Modal State (Step 1: Confirm, Step 2: Verify Admin Password)
  const [logoutStep, setLogoutStep] = useState(0);
  const [logoutPassword, setLogoutPassword] = useState('');
  const [logoutShowPwd, setLogoutShowPwd] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [logoutVerifying, setLogoutVerifying] = useState(false);

  const openLogoutAuth = useCallback(() => {
    setLogoutPassword('');
    setLogoutShowPwd(false);
    setLogoutError('');
    setLogoutVerifying(false);
    setLogoutStep(1);
  }, []);

  const closeLogoutAuth = useCallback(() => {
    if (logoutVerifying) return;
    setLogoutStep(0);
    setLogoutPassword('');
    setLogoutShowPwd(false);
    setLogoutError('');
  }, [logoutVerifying]);

  const handleConfirmLogoutVerify = useCallback(async () => {
    const clean = (logoutPassword || '').trim();
    if (!clean) {
      setLogoutError('Please enter your admin password to verify logout.');
      return;
    }
    setLogoutVerifying(true);
    setLogoutError('');
    try {
      await adminLogin(clean);
      setLogoutStep(0);
      setLogoutPassword('');
      await logout();
    } catch (err) {
      setLogoutError(err?.message || 'Incorrect password. Logout denied.');
    } finally {
      setLogoutVerifying(false);
    }
  }, [logoutPassword, logout]);

  // 1/2 Screen Width Hamburger Drawer State
  const [menuVisible, setMenuVisible] = useState(false);
  const menuVisibleRef = useRef(false);
  const subBackHandlerRef = useRef(null);
  const drawerSlide = useRef(new Animated.Value(HALF_SCREEN_OFFSET)).current;
  const backdropFade = useRef(new Animated.Value(0)).current;

  const registerSubBackHandler = useCallback((fn) => {
    subBackHandlerRef.current = fn;
    return () => {
      if (subBackHandlerRef.current === fn) {
        subBackHandlerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    historyStackRef.current = historyStack;
  }, [historyStack]);

  useEffect(() => {
    menuVisibleRef.current = menuVisible;
  }, [menuVisible]);

  // Smooth screen transition animation on tab switch
  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    screenFade.setValue(0.35);
    screenSlide.setValue(10);
    Animated.parallel([
      Animated.timing(screenFade, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(screenSlide, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [activeTab, screenFade, screenSlide]);

  const openMenu = useCallback(() => {
    menuVisibleRef.current = true;
    setMenuVisible(true);
    drawerSlide.setValue(HALF_SCREEN_OFFSET);
    backdropFade.setValue(0);
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      }),
      Animated.spring(drawerSlide, {
        toValue: 0,
        speed: 20,
        bounciness: 4,
        useNativeDriver: true
      })
    ]).start();
  }, [drawerSlide, backdropFade]);

  const closeMenu = useCallback((callback) => {
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true
      }),
      Animated.timing(drawerSlide, {
        toValue: HALF_SCREEN_OFFSET,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true
      })
    ]).start(() => {
      menuVisibleRef.current = false;
      setMenuVisible(false);
      if (typeof callback === 'function') callback();
    });
  }, [drawerSlide, backdropFade]);

  // Step back to previous page (supports sub-screen handlers & closes menu cleanly), ending at Overview
  const handleGoBack = useCallback(() => {
    if (menuVisibleRef.current) {
      closeMenu();
      return true;
    }

    if (typeof subBackHandlerRef.current === 'function' && subBackHandlerRef.current()) {
      return true;
    }

    const stack = historyStackRef.current;
    if (stack.length > 1) {
      const leaving = stack[stack.length - 1];
      const next = stack.slice(0, -1);
      historyStackRef.current = next;
      setOpenNewAppointmentModal(false);
      setHistoryStack(next);
      if (leaving?.fromMenu) {
        requestAnimationFrame(() => openMenu());
      }
      return true;
    }

    const current = stack[0]?.tab || 'overview';
    if (current !== 'overview') {
      const next = [{ tab: 'overview', fromMenu: false }];
      historyStackRef.current = next;
      setOpenNewAppointmentModal(false);
      setHistoryStack(next);
      if (stack[0]?.fromMenu) {
        requestAnimationFrame(() => openMenu());
      }
      return true;
    }

    // Already on Overview (final/home page), let Android handle default exit
    return false;
  }, [closeMenu, openMenu]);

  // Handle Android Hardware Back Button using the shared step-back handler
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleGoBack);
    return () => subscription.remove();
  }, [handleGoBack]);

  const fetchBadges = async () => {
    try {
      const stats = await getAdminStats();
      if (stats?.counts) {
        setCounts({
          pendingAppointments: stats.counts.pendingAppointments || 0,
          unreadMessages: stats.counts.unreadMessages || 0
        });
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchBadges();
    const interval = setInterval(fetchBadges, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleNavigateTab = useCallback((tabKey, { fromMenu = false } = {}) => {
    if (tabKey !== 'appointments') setOpenNewAppointmentModal(false);

    if (tabKey === 'overview') {
      const next = [{ tab: 'overview', fromMenu: false }];
      historyStackRef.current = next;
      setHistoryStack(next);
      return;
    }

    setHistoryStack(prev => {
      const current = prev[prev.length - 1]?.tab;
      if (current === tabKey) return prev;
      // Ensure 'overview' always remains the root/last page in history
      const base = prev[0]?.tab === 'overview' ? prev : [{ tab: 'overview', fromMenu: false }, ...prev];
      const next = [...base, { tab: tabKey, fromMenu: !!fromMenu }];
      historyStackRef.current = next;
      return next;
    });
  }, []);

  const handleSelectMenuItem = (tabKey) => {
    setMenuResetSeq(seq => seq + 1);
    handleNavigateTab(tabKey, { fromMenu: true });
    closeMenu();
  };

  const handleQuickNewAppointment = () => {
    setOpenNewAppointmentModal(true);
    handleNavigateTab('appointments');
  };

  const totalBadges = (counts.pendingAppointments || 0) + (counts.unreadMessages || 0);

  return (
    <NavigationProvider
      value={{
        activeTab,
        navigateTab: handleNavigateTab,
        goBack: handleGoBack,
        openMenu,
        closeMenu,
        registerSubBackHandler,
        counts,
        totalBadges
      }}
    >
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.safeArea, { backgroundColor: theme.colors.headerBg }]}
      >
        <StatusBar
          barStyle={theme.dark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.colors.headerBg}
        />

        <Animated.View
          style={[
            styles.contentContainer,
            {
              backgroundColor: theme.colors.background,
              opacity: screenFade,
              transform: [{ translateY: screenSlide }]
            }
          ]}
        >
          {activeTab === 'overview' && (
            <OverviewScreen
              onNavigateTab={handleNavigateTab}
              onOpenNewAppointment={handleQuickNewAppointment}
            />
          )}
          {activeTab === 'appointments' && (
            <AppointmentsScreen
              initialOpenModal={openNewAppointmentModal}
            />
          )}
          {activeTab === 'messages' && <MessagesScreen />}
          {activeTab === 'reviews' && <ReviewsScreen />}
          {activeTab === 'chatlogs' && <ChatLogsScreen />}
          {activeTab === 'content' && <ContentScreen resetKey={menuResetSeq} />}
          {activeTab === 'settings' && <SettingsScreen resetKey={menuResetSeq} />}
          {activeTab === 'activity' && <ActivityScreen onNavigateTab={handleNavigateTab} />}
        </Animated.View>

        {/* Half-Screen (1/2) Right-Side Hamburger Drawer */}
        <Modal
          visible={menuVisible}
          transparent
          animationType="none"
          onRequestClose={() => closeMenu()}
        >
          <View style={styles.modalRoot}>
            <Animated.View style={[styles.backdrop, { opacity: backdropFade }]}>
              <Pressable style={StyleSheet.absoluteFill} onPress={() => closeMenu()} />
            </Animated.View>

            <Animated.View
              style={[
                styles.drawerContainer,
                {
                  backgroundColor: theme.colors.surface,
                  borderLeftColor: theme.colors.cardBorder,
                  transform: [{ translateX: drawerSlide }]
                }
              ]}
            >
              {/* Clinical Top Strip */}
              <View style={[styles.drawerHero, { backgroundColor: theme.colors.heroBg, borderBottomColor: theme.colors.heroBorder }]}>
                <View style={styles.drawerTopBar}>
                  <View style={styles.drawerCrossRow}>
                    <ClinicalCrossIcon size={15} color="#ffffff" bg="#0ea5e9" />
                    <Text style={styles.drawerMenuTitle}>MENU</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => closeMenu()}
                    style={styles.closeBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={styles.closeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <AnimatedScaleButton
                  scaleTo={0.97}
                  onPress={() => handleSelectMenuItem('overview')}
                  style={styles.drawerAvatarBlock}
                >
                  <View style={styles.drawerAvatarWrap}>
                    <View style={styles.drawerAvatarFrame}>
                      <Image source={doctorAvatar} style={styles.drawerAvatar} resizeMode="cover" />
                    </View>
                    <View style={[styles.drawerDotWrap, { backgroundColor: theme.colors.heroBg }]}>
                      <VitalPulseDot color="#34d399" size={6.5} />
                    </View>
                  </View>
                  <Text style={styles.drawerDocName} numberOfLines={1}>Dr. Shiva Singh</Text>
                  <Text style={styles.drawerDocRole} numberOfLines={1}>Critical Care Specialist</Text>
                  <Text style={styles.drawerDocCred} numberOfLines={2}>
                    MBBS, B.Sc. CCM · Reg. No. 79855
                  </Text>
                </AnimatedScaleButton>
              </View>

              {/* Menu Items */}
              <ScrollView
                style={styles.menuScroll}
                contentContainerStyle={styles.menuScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <CompactMenuList
                  items={MENU_ITEMS.map(item => ({
                    ...item,
                    badgeCount: item.badgeKey ? counts[item.badgeKey] : 0
                  }))}
                  activeKey={activeTab}
                  onSelect={handleSelectMenuItem}
                  theme={theme}
                  compact
                />
              </ScrollView>

              {/* Drawer Bottom Logout */}
              <View style={[styles.drawerFooter, { borderTopColor: theme.colors.cardBorder }]}>
                <AnimatedScaleButton
                  onPress={() => closeMenu(() => openLogoutAuth())}
                  style={[styles.drawerLogoutBtn, { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerLight }]}
                >
                  <Text style={[styles.drawerLogoutText, { color: theme.colors.danger }]} numberOfLines={1}>
                    🚪 Logout
                  </Text>
                </AnimatedScaleButton>
              </View>
            </Animated.View>
          </View>
        </Modal>

        {/* Double-Authentication Logout Modal */}
        <Modal
          visible={logoutStep > 0}
          transparent
          animationType="fade"
          onRequestClose={closeLogoutAuth}
        >
          <View style={styles.authModalOverlay}>
            <View style={[styles.authModalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder }]}>
              <View style={styles.authBadgeRow}>
                <View style={[styles.authStepPill, { backgroundColor: theme.colors.dangerLight }]}>
                  <Text style={[styles.authStepPillText, { color: theme.colors.danger }]}>
                    {logoutStep === 1 ? 'STEP 1 OF 2 · CONFIRMATION' : 'STEP 2 OF 2 · SECURITY CHECK'}
                  </Text>
                </View>
              </View>

              {logoutStep === 1 ? (
                <>
                  <Text style={[styles.authTitle, { color: theme.colors.text }]}>
                    Confirm Logout
                  </Text>
                  <Text style={[styles.authDesc, { color: theme.colors.textSecondary }]}>
                    Are you sure you want to log out of the Dr. Shiva Singh Admin Portal? Next step requires admin password verification.
                  </Text>

                  <View style={styles.authBtnRow}>
                    <TouchableOpacity
                      onPress={closeLogoutAuth}
                      style={[styles.authSecondaryBtn, { borderColor: theme.colors.border }]}
                    >
                      <Text style={[styles.authSecondaryText, { color: theme.colors.textSecondary }]}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setLogoutStep(2)}
                      style={[styles.authPrimaryBtn, { backgroundColor: theme.colors.danger }]}
                    >
                      <Text style={styles.authPrimaryText}>Continue →</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.authTitle, { color: theme.colors.text }]}>
                    Verify Admin Password
                  </Text>
                  <Text style={[styles.authDesc, { color: theme.colors.textSecondary }]}>
                    Enter your admin security password to complete double authentication and sign out.
                  </Text>

                  <View
                    style={[
                      styles.authInputWrap,
                      {
                        backgroundColor: theme.colors.surfaceHighlight,
                        borderColor: logoutError ? theme.colors.danger : theme.colors.border
                      }
                    ]}
                  >
                    <TextInput
                      style={[styles.authInput, { color: theme.colors.text }]}
                      placeholder="Enter admin password..."
                      placeholderTextColor={theme.colors.textMuted}
                      secureTextEntry={!logoutShowPwd}
                      autoCapitalize="none"
                      autoFocus
                      value={logoutPassword}
                      onChangeText={(t) => {
                        setLogoutPassword(t);
                        if (logoutError) setLogoutError('');
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => setLogoutShowPwd(s => !s)}
                      style={styles.authEyeBtn}
                    >
                      <Text style={{ fontSize: 15 }}>{logoutShowPwd ? '🙈' : '👁️'}</Text>
                    </TouchableOpacity>
                  </View>

                  {logoutError ? (
                    <Text style={[styles.authErrorText, { color: theme.colors.danger }]}>
                      {logoutError}
                    </Text>
                  ) : null}

                  <View style={styles.authBtnRow}>
                    <TouchableOpacity
                      onPress={() => {
                        if (!logoutVerifying) {
                          setLogoutError('');
                          setLogoutStep(1);
                        }
                      }}
                      disabled={logoutVerifying}
                      style={[styles.authSecondaryBtn, { borderColor: theme.colors.border }]}
                    >
                      <Text style={[styles.authSecondaryText, { color: theme.colors.textSecondary }]}>← Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleConfirmLogoutVerify}
                      disabled={logoutVerifying}
                      style={[styles.authPrimaryBtn, { backgroundColor: theme.colors.danger, opacity: logoutVerifying ? 0.7 : 1 }]}
                    >
                      {logoutVerifying ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={styles.authPrimaryText}>Verify & Logout</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </NavigationProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  contentContainer: {
    flex: 1
  },
  modalRoot: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 10, 22, 0.48)'
  },
  drawerContainer: {
    width: '50%',
    height: '100%',
    borderLeftWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 16
  },
  drawerHero: {
    paddingTop: 40,
    paddingBottom: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1
  },
  drawerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  drawerCrossRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  drawerMenuTitle: {
    color: '#7dd3fc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800'
  },
  drawerAvatarBlock: {
    alignItems: 'center'
  },
  drawerAvatarWrap: {
    position: 'relative',
    marginBottom: 8
  },
  drawerAvatarFrame: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#38bdf8',
    overflow: 'hidden',
    position: 'relative'
  },
  drawerAvatar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '150%'
  },
  drawerDotWrap: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    borderRadius: 9,
    padding: 2
  },
  drawerDocName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center'
  },
  drawerDocRole: {
    color: '#7dd3fc',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center'
  },
  drawerDocCred: {
    color: '#bae6fd',
    fontSize: 9.5,
    fontWeight: '500',
    marginTop: 2,
    textAlign: 'center',
    lineHeight: 13
  },
  menuScroll: {
    flex: 1
  },
  menuScrollContent: {
    padding: 12,
    paddingBottom: 16
  },
  drawerFooter: {
    padding: 12,
    paddingBottom: 52,
    borderTopWidth: 1
  },
  drawerLogoutBtn: {
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  drawerLogoutText: {
    fontSize: 12.5,
    fontWeight: '800'
  },
  authModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 22, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  authModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12
  },
  authBadgeRow: {
    flexDirection: 'row',
    marginBottom: 10
  },
  authStepPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8
  },
  authStepPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6
  },
  authTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6
  },
  authDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16
  },
  authInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 8
  },
  authInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14
  },
  authEyeBtn: {
    padding: 6
  },
  authErrorText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8
  },
  authBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8
  },
  authSecondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  authSecondaryText: {
    fontSize: 13.5,
    fontWeight: '700'
  },
  authPrimaryBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  authPrimaryText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800'
  }
});
