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
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { NavigationProvider } from '../context/NavigationContext';
import { getAdminStats } from '../services/api';
import {
  AnimatedScaleButton,
  VitalPulseDot,
  ClinicalCrossIcon
} from '../components/MedicalUI';

import OverviewScreen from './OverviewScreen';
import AppointmentsScreen from './AppointmentsScreen';
import MessagesScreen from './MessagesScreen';
import ReviewsScreen from './ReviewsScreen';
import ChatLogsScreen from './ChatLogsScreen';
import ContentScreen from './ContentScreen';
import SettingsScreen from './SettingsScreen';

const doctorAvatar = require('../../assets/doctor.jpg');
const HALF_SCREEN_OFFSET = Math.ceil(Dimensions.get('window').width * 0.55);

// Overview is intentionally excluded — it is always the home/last page
const MENU_ITEMS = [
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
    key: 'chatlogs',
    label: 'Bot Logs',
    icon: '🤖'
  },
  {
    key: 'content',
    label: 'CMS',
    icon: '📝'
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
  const [historyStack, setHistoryStack] = useState(['overview']);
  const historyStackRef = useRef(['overview']);
  const activeTab = historyStack[historyStack.length - 1] || 'overview';

  const [counts, setCounts] = useState({
    pendingAppointments: 0,
    unreadMessages: 0
  });

  // Flag to automatically trigger appointment modal if user tapped quick action
  const [openNewAppointmentModal, setOpenNewAppointmentModal] = useState(false);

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

  // Handle Android Hardware Back Button -> step back to previous page only, ending at Overview
  useEffect(() => {
    const onBackPress = () => {
      if (menuVisibleRef.current) {
        closeMenu();
        return true;
      }

      if (typeof subBackHandlerRef.current === 'function' && subBackHandlerRef.current()) {
        return true;
      }

      const stack = historyStackRef.current;
      if (stack.length > 1) {
        const next = stack.slice(0, -1);
        historyStackRef.current = next;
        setOpenNewAppointmentModal(false);
        setHistoryStack(next);
        return true;
      }

      const current = stack[0] || 'overview';
      if (current !== 'overview') {
        historyStackRef.current = ['overview'];
        setOpenNewAppointmentModal(false);
        setHistoryStack(['overview']);
        return true;
      }

      // Already on Overview (final/home page), let Android handle default exit
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [closeMenu]);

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

  const handleNavigateTab = useCallback((tabKey) => {
    if (tabKey !== 'appointments') setOpenNewAppointmentModal(false);

    if (tabKey === 'overview') {
      historyStackRef.current = ['overview'];
      setHistoryStack(['overview']);
      return;
    }

    setHistoryStack(prev => {
      const current = prev[prev.length - 1];
      if (current === tabKey) return prev;
      // Ensure 'overview' always remains the root/last page in history
      const base = prev[0] === 'overview' ? prev : ['overview', ...prev];
      const next = [...base, tabKey];
      historyStackRef.current = next;
      return next;
    });
  }, []);

  const handleSelectMenuItem = (tabKey) => {
    handleNavigateTab(tabKey);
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
          {activeTab === 'content' && <ContentScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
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

                <View style={styles.drawerAvatarBlock}>
                  <View style={styles.drawerAvatarWrap}>
                    <Image source={doctorAvatar} style={styles.drawerAvatar} resizeMode="cover" />
                    <View style={[styles.drawerDotWrap, { backgroundColor: theme.colors.heroBg }]}>
                      <VitalPulseDot color="#34d399" size={6.5} />
                    </View>
                  </View>
                  <Text style={styles.drawerDocName} numberOfLines={1}>Dr. Shiva Singh</Text>
                  <Text style={styles.drawerDocRole} numberOfLines={1}>Critical Care Specialist</Text>
                  <Text style={styles.drawerDocCred} numberOfLines={2}>
                    MBBS, B.Sc. CCM · Reg. No. 79855
                  </Text>
                </View>
              </View>

              {/* Menu Items */}
              <ScrollView
                style={styles.menuScroll}
                contentContainerStyle={styles.menuScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {MENU_ITEMS.map(item => {
                  const isActive = activeTab === item.key;
                  const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;

                  return (
                    <AnimatedScaleButton
                      key={item.key}
                      scaleTo={0.96}
                      onPress={() => handleSelectMenuItem(item.key)}
                      style={[
                        styles.menuItem,
                        {
                          backgroundColor: isActive ? theme.colors.primaryLight : theme.colors.surfaceHighlight,
                          borderColor: isActive ? theme.colors.primary : theme.colors.cardBorder,
                          borderLeftWidth: isActive ? 4 : 1
                        }
                      ]}
                    >
                      <View
                        style={[
                          styles.menuIconBox,
                          {
                            backgroundColor: isActive ? theme.colors.primary : theme.colors.card
                          }
                        ]}
                      >
                        <Text style={styles.menuIcon}>{item.icon}</Text>
                      </View>

                      <Text
                        style={[
                          styles.menuLabel,
                          { color: isActive ? theme.colors.primary : theme.colors.text }
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>

                      {badgeCount > 0 ? (
                        <View style={styles.drawerBadgePill}>
                          <Text style={styles.drawerBadgeText}>
                            {badgeCount > 9 ? '9+' : badgeCount}
                          </Text>
                        </View>
                      ) : isActive ? (
                        <VitalPulseDot color={theme.colors.primary} size={6} />
                      ) : (
                        <Text style={{ color: theme.colors.textMuted, fontSize: 15, fontWeight: '700' }}>›</Text>
                      )}
                    </AnimatedScaleButton>
                  );
                })}
              </ScrollView>

              {/* Drawer Bottom Sign Out */}
              <View style={[styles.drawerFooter, { borderTopColor: theme.colors.cardBorder }]}>
                <AnimatedScaleButton
                  onPress={() => closeMenu(() => logout())}
                  style={[styles.drawerLogoutBtn, { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerLight }]}
                >
                  <Text style={[styles.drawerLogoutText, { color: theme.colors.danger }]} numberOfLines={1}>
                    🚪 Sign Out
                  </Text>
                </AnimatedScaleButton>
              </View>
            </Animated.View>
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
  drawerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#38bdf8'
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
    gap: 9,
    paddingBottom: 16
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  menuIcon: {
    fontSize: 16
  },
  menuLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800'
  },
  drawerBadgePill: {
    backgroundColor: '#ef4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5
  },
  drawerBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900'
  },
  drawerFooter: {
    padding: 12,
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
  }
});
