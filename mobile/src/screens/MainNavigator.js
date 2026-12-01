import React, { useState, useEffect, useRef } from 'react';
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
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { NavigationProvider } from '../context/NavigationContext';
import { getAdminStats } from '../services/api';
import {
  AnimatedScaleButton,
  VitalPulseDot,
  ClinicalCrossIcon,
  EcgMonitorBar
} from '../components/MedicalUI';

import OverviewScreen from './OverviewScreen';
import AppointmentsScreen from './AppointmentsScreen';
import MessagesScreen from './MessagesScreen';
import ReviewsScreen from './ReviewsScreen';
import ChatLogsScreen from './ChatLogsScreen';
import ContentScreen from './ContentScreen';
import SettingsScreen from './SettingsScreen';

const doctorAvatar = require('../../assets/doctor.jpg');

const MENU_ITEMS = [
  {
    key: 'overview',
    label: 'Overview',
    subtitle: 'Practice Command & Telemetry',
    icon: '🩺'
  },
  {
    key: 'appointments',
    label: 'Visits',
    subtitle: 'Appointments & OPD Schedule',
    icon: '📅',
    badgeKey: 'pendingAppointments'
  },
  {
    key: 'messages',
    label: 'Inbox',
    subtitle: 'Patient Contact Inquiries',
    icon: '✉️',
    badgeKey: 'unreadMessages'
  },
  {
    key: 'reviews',
    label: 'Reviews',
    subtitle: 'Verified Patient Testimonials',
    icon: '⭐'
  },
  {
    key: 'chatlogs',
    label: 'Bot Logs',
    subtitle: '24/7 AI Assistant Transcripts',
    icon: '🤖'
  },
  {
    key: 'content',
    label: 'CMS',
    subtitle: 'Website Profile & OPD Info',
    icon: '📝'
  },
  {
    key: 'settings',
    label: 'Settings',
    subtitle: 'Theme, Security & Diagnostics',
    icon: '⚙️'
  }
];

export default function MainNavigator() {
  const { theme } = useTheme();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [counts, setCounts] = useState({
    pendingAppointments: 0,
    unreadMessages: 0
  });

  // Flag to automatically trigger appointment modal if user tapped quick action
  const [openNewAppointmentModal, setOpenNewAppointmentModal] = useState(false);

  // Hamburger Drawer State
  const [menuVisible, setMenuVisible] = useState(false);
  const drawerSlide = useRef(new Animated.Value(320)).current;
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

  const openMenu = () => {
    setMenuVisible(true);
    drawerSlide.setValue(320);
    backdropFade.setValue(0);
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true
      }),
      Animated.spring(drawerSlide, {
        toValue: 0,
        speed: 18,
        bounciness: 5,
        useNativeDriver: true
      })
    ]).start();
  };

  const closeMenu = (callback) => {
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true
      }),
      Animated.timing(drawerSlide, {
        toValue: 320,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true
      })
    ]).start(() => {
      setMenuVisible(false);
      if (typeof callback === 'function') callback();
    });
  };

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

  const handleNavigateTab = (tabKey) => {
    if (tabKey !== 'appointments') setOpenNewAppointmentModal(false);
    setActiveTab(tabKey);
  };

  const handleSelectMenuItem = (tabKey) => {
    closeMenu(() => handleNavigateTab(tabKey));
  };

  const handleQuickNewAppointment = () => {
    setActiveTab('appointments');
    setOpenNewAppointmentModal(true);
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

        {/* Right-Corner Clinical Hamburger Navigation Drawer */}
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
              {/* Drawer Clinical Identity Header */}
              <View style={[styles.drawerHero, { backgroundColor: theme.colors.heroBg, borderBottomColor: theme.colors.heroBorder }]}>
                <View style={styles.drawerHeroTop}>
                  <View style={styles.drawerAvatarWrap}>
                    <Image source={doctorAvatar} style={styles.drawerAvatar} resizeMode="cover" />
                    <View style={[styles.drawerDotWrap, { backgroundColor: theme.colors.heroBg }]}>
                      <VitalPulseDot color="#34d399" size={7} />
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.drawerDocName} numberOfLines={1}>Dr. Shiva Singh</Text>
                      <ClinicalCrossIcon size={15} color="#ffffff" bg="#0ea5e9" />
                    </View>
                    <Text style={styles.drawerDocRole} numberOfLines={1}>
                      Critical Care Specialist
                    </Text>
                    <Text style={styles.drawerDocReg}>MBBS, B.Sc. CCM · Reg #79855</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => closeMenu()}
                    style={styles.closeBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={styles.closeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.drawerEcgStrip}>
                  <EcgMonitorBar
                    label="CLINICAL MENU"
                    accentColor="#34d399"
                    trackColor="rgba(255,255,255,0.14)"
                    textColor="#bae6fd"
                  />
                </View>
              </View>

              {/* Scrollable Menu Items */}
              <ScrollView
                style={styles.menuScroll}
                contentContainerStyle={styles.menuScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Text style={[styles.menuSectionTitle, { color: theme.colors.textMuted }]}>
                  ADMIN CONTROL MODULES
                </Text>

                {MENU_ITEMS.map(item => {
                  const isActive = activeTab === item.key;
                  const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;

                  return (
                    <AnimatedScaleButton
                      key={item.key}
                      scaleTo={0.97}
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

                      <View style={styles.menuTextCol}>
                        <Text
                          style={[
                            styles.menuLabel,
                            { color: isActive ? theme.colors.primary : theme.colors.text }
                          ]}
                        >
                          {item.label}
                        </Text>
                        <Text
                          style={[styles.menuSub, { color: theme.colors.textMuted }]}
                          numberOfLines={1}
                        >
                          {item.subtitle}
                        </Text>
                      </View>

                      {badgeCount > 0 ? (
                        <View style={styles.drawerBadgePill}>
                          <Text style={styles.drawerBadgeText}>
                            {badgeCount > 99 ? '99+' : badgeCount}
                          </Text>
                        </View>
                      ) : isActive ? (
                        <VitalPulseDot color={theme.colors.primary} size={7} />
                      ) : (
                        <Text style={{ color: theme.colors.textMuted, fontSize: 16, fontWeight: '700' }}>›</Text>
                      )}
                    </AnimatedScaleButton>
                  );
                })}
              </ScrollView>

              {/* Drawer Bottom Actions */}
              <View style={[styles.drawerFooter, { borderTopColor: theme.colors.cardBorder }]}>
                <AnimatedScaleButton
                  onPress={() => closeMenu(() => logout())}
                  style={[styles.drawerLogoutBtn, { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerLight }]}
                >
                  <Text style={[styles.drawerLogoutText, { color: theme.colors.danger }]}>
                    🚪 Sign Out of Admin Portal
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
    backgroundColor: 'rgba(5, 10, 22, 0.58)'
  },
  drawerContainer: {
    width: '84%',
    maxWidth: 340,
    height: '100%',
    borderLeftWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 18
  },
  drawerHero: {
    paddingTop: 42,
    paddingBottom: 16,
    paddingHorizontal: 18,
    borderBottomWidth: 1
  },
  drawerHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14
  },
  drawerAvatarWrap: {
    position: 'relative'
  },
  drawerAvatar: {
    width: 52,
    height: 52,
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
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3
  },
  drawerDocRole: {
    color: '#7dd3fc',
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1
  },
  drawerDocReg: {
    color: '#bae6fd',
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800'
  },
  drawerEcgStrip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.2)'
  },
  menuScroll: {
    flex: 1
  },
  menuScrollContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 24
  },
  menuSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  menuIcon: {
    fontSize: 18
  },
  menuTextCol: {
    flex: 1
  },
  menuLabel: {
    fontSize: 14.5,
    fontWeight: '800'
  },
  menuSub: {
    fontSize: 11,
    marginTop: 1
  },
  drawerBadgePill: {
    backgroundColor: '#ef4444',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6
  },
  drawerBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900'
  },
  drawerFooter: {
    padding: 16,
    borderTopWidth: 1
  },
  drawerLogoutBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  drawerLogoutText: {
    fontSize: 13,
    fontWeight: '800'
  }
});
