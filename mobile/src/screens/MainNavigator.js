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
  BackHandler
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
  const activeTab = historyStack[historyStack.length - 1] || 'overview';

  const [counts, setCounts] = useState({
    pendingAppointments: 0,
    unreadMessages: 0
  });

  // Flag to automatically trigger appointment modal if user tapped quick action
  const [openNewAppointmentModal, setOpenNewAppointmentModal] = useState(false);

  // 1/3 Screen Width Hamburger Drawer State
  const [menuVisible, setMenuVisible] = useState(false);
  const drawerSlide = useRef(new Animated.Value(200)).current;
  const backdropFade = useRef(new Animated.Value(0)).current;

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
    setMenuVisible(true);
    drawerSlide.setValue(200);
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
        toValue: 200,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true
      })
    ]).start(() => {
      setMenuVisible(false);
      if (typeof callback === 'function') callback();
    });
  }, [drawerSlide, backdropFade]);

  // Handle Android Hardware Back Button -> previous page, always ending at Overview
  useEffect(() => {
    const onBackPress = () => {
      if (menuVisible) {
        closeMenu();
        return true;
      }

      if (historyStack.length > 1) {
        setOpenNewAppointmentModal(false);
        setHistoryStack(prev => {
          const next = prev.slice(0, -1);
          return next.length > 0 ? next : ['overview'];
        });
        return true;
      }

      if (activeTab !== 'overview') {
        setOpenNewAppointmentModal(false);
        setHistoryStack(['overview']);
        return true;
      }

      // On Overview (root/last page), allow system default back behavior
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [menuVisible, historyStack, activeTab, closeMenu]);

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
      setHistoryStack(['overview']);
      return;
    }

    setHistoryStack(prev => {
      const current = prev[prev.length - 1];
      if (current === tabKey) return prev;
      // Ensure 'overview' always stays anchored as the bottom/last page
      const base = prev[0] === 'overview' ? prev : ['overview', ...prev];
      return [...base, tabKey];
    });
  }, []);

  const handleSelectMenuItem = (tabKey) => {
    closeMenu(() => handleNavigateTab(tabKey));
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

        {/* Compact 1/3 Screen Right-Side Hamburger Drawer */}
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
              {/* Compact Clinical Top Strip */}
              <View style={[styles.drawerHero, { backgroundColor: theme.colors.heroBg, borderBottomColor: theme.colors.heroBorder }]}>
                <View style={styles.drawerTopBar}>
                  <View style={styles.drawerCrossRow}>
                    <ClinicalCrossIcon size={14} color="#ffffff" bg="#0ea5e9" />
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
                      <VitalPulseDot color="#34d399" size={6} />
                    </View>
                  </View>
                  <Text style={styles.drawerDocName} numberOfLines={1}>Dr. Shiva Singh</Text>
                  <Text style={styles.drawerDocRole} numberOfLines={2}>Critical Care Specialist</Text>
                  <Text style={styles.drawerDocCred} numberOfLines={2}>
                    MBBS, B.Sc. CCM{'\n'}Reg. No. 79855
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
                      scaleTo={0.95}
                      onPress={() => handleSelectMenuItem(item.key)}
                      style={[
                        styles.menuItem,
                        {
                          backgroundColor: isActive ? theme.colors.primaryLight : theme.colors.surfaceHighlight,
                          borderColor: isActive ? theme.colors.primary : theme.colors.cardBorder,
                          borderLeftWidth: isActive ? 3.5 : 1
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
                        {badgeCount > 0 && (
                          <View style={styles.drawerBadgePill}>
                            <Text style={styles.drawerBadgeText}>
                              {badgeCount > 9 ? '9+' : badgeCount}
                            </Text>
                          </View>
                        )}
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
    backgroundColor: 'rgba(5, 10, 22, 0.45)'
  },
  drawerContainer: {
    width: '34%',
    minWidth: 126,
    maxWidth: 152,
    height: '100%',
    borderLeftWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 16
  },
  drawerHero: {
    paddingTop: 38,
    paddingBottom: 14,
    paddingHorizontal: 10,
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
    gap: 4
  },
  drawerMenuTitle: {
    color: '#7dd3fc',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800'
  },
  drawerAvatarBlock: {
    alignItems: 'center'
  },
  drawerAvatarWrap: {
    position: 'relative',
    marginBottom: 6
  },
  drawerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#38bdf8'
  },
  drawerDotWrap: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    borderRadius: 8,
    padding: 2
  },
  drawerDocName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center'
  },
  drawerDocRole: {
    color: '#7dd3fc',
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center'
  },
  drawerDocCred: {
    color: '#bae6fd',
    fontSize: 8.5,
    fontWeight: '500',
    marginTop: 2,
    textAlign: 'center',
    lineHeight: 11.5
  },
  menuScroll: {
    flex: 1
  },
  menuScrollContent: {
    padding: 10,
    gap: 8,
    paddingBottom: 16
  },
  menuItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  menuIcon: {
    fontSize: 17
  },
  menuLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    textAlign: 'center'
  },
  drawerBadgePill: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: '#ef4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff'
  },
  drawerBadgeText: {
    color: '#ffffff',
    fontSize: 8.5,
    fontWeight: '900'
  },
  drawerFooter: {
    padding: 10,
    borderTopWidth: 1
  },
  drawerLogoutBtn: {
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  drawerLogoutText: {
    fontSize: 11,
    fontWeight: '800'
  }
});
