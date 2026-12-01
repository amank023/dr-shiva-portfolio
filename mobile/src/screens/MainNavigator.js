import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
  Animated,
  Easing
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getAdminStats } from '../services/api';

import OverviewScreen from './OverviewScreen';
import AppointmentsScreen from './AppointmentsScreen';
import MessagesScreen from './MessagesScreen';
import ReviewsScreen from './ReviewsScreen';
import ChatLogsScreen from './ChatLogsScreen';
import ContentScreen from './ContentScreen';
import SettingsScreen from './SettingsScreen';

const TABS = [
  { key: 'overview', label: 'Overview', icon: '🩺' },
  { key: 'appointments', label: 'Visits', icon: '📅', badgeKey: 'pendingAppointments' },
  { key: 'messages', label: 'Inbox', icon: '✉️', badgeKey: 'unreadMessages' },
  { key: 'reviews', label: 'Reviews', icon: '⭐' },
  { key: 'chatlogs', label: 'Bot Logs', icon: '🤖' },
  { key: 'content', label: 'CMS', icon: '📝' },
  { key: 'settings', label: 'Settings', icon: '⚙️' }
];

function AnimatedTabButton({ tab, isActive, badgeCount, theme, onPress }) {
  const scaleAnim = useRef(new Animated.Value(isActive ? 1.05 : 1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isActive ? 1.06 : 1,
      speed: 22,
      bounciness: 10,
      useNativeDriver: true
    }).start();
  }, [isActive, scaleAnim]);

  return (
    <TouchableOpacity
      style={[
        styles.tabItem,
        isActive && {
          backgroundColor: theme.colors.primaryLight,
          borderRadius: 16
        }
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: scaleAnim }] }}>
        <View style={styles.iconWrapper}>
          <Text style={styles.tabIcon}>{tab.icon}</Text>
          {badgeCount > 0 && (
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Text>
            </View>
          )}
        </View>
        <Text
          style={[
            styles.tabLabel,
            {
              color: isActive ? theme.colors.primary : theme.colors.textMuted,
              fontWeight: isActive ? '800' : '600'
            }
          ]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
        {isActive && (
          <View style={[styles.activeIndicator, { backgroundColor: theme.colors.primary }]} />
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function MainNavigator() {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [counts, setCounts] = useState({
    pendingAppointments: 0,
    unreadMessages: 0
  });

  // Flag to automatically trigger appointment modal if user tapped quick action
  const [openNewAppointmentModal, setOpenNewAppointmentModal] = useState(false);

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
    setActiveTab(tabKey);
  };

  const handleQuickNewAppointment = () => {
    setActiveTab('appointments');
    setOpenNewAppointmentModal(true);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} backgroundColor={theme.colors.headerBg} />
      <Animated.View
        style={[
          styles.contentContainer,
          {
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

      {/* Persistent Clinical Bottom Tab Navigation Dock */}
      <View
        style={[
          styles.tabBarWrapper,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.cardBorder
          }
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContainer}
        >
          {TABS.map(tab => {
            const isActive = activeTab === tab.key;
            const badgeCount = tab.badgeKey ? counts[tab.badgeKey] : 0;

            return (
              <AnimatedTabButton
                key={tab.key}
                tab={tab}
                isActive={isActive}
                badgeCount={badgeCount}
                theme={theme}
                onPress={() => {
                  if (tab.key !== 'appointments') setOpenNewAppointmentModal(false);
                  setActiveTab(tab.key);
                }}
              />
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 0
  },
  contentContainer: {
    flex: 1
  },
  tabBarWrapper: {
    borderTopWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10
  },
  tabScrollContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 4
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 13,
    minWidth: 64
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabIcon: {
    fontSize: 19,
    marginBottom: 2
  },
  badgePill: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff'
  },
  badgePillText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800'
  },
  tabLabel: {
    fontSize: 10.5,
    marginTop: 2
  },
  activeIndicator: {
    width: 16,
    height: 3,
    borderRadius: 2,
    marginTop: 3
  }
});
