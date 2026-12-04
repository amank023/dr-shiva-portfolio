import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { VitalPulseDot, AnimatedScaleButton } from './MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

export default function Header({ title }) {
  const { theme, isDark } = useTheme();
  const nav = useAppNavigation();

  const totalBadges = nav?.totalBadges || 0;

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.colors.headerBg,
          borderBottomColor: theme.colors.cardBorder
        }
      ]}
    >
      <View style={styles.mainRow}>
        {/* Left Symmetric Spacer keeps Avatar + Name centered */}
        <View style={styles.sideSlot} />

        {/* Center: Profile Picture + Name (single clean centered unit, no subtitle) */}
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => nav?.navigateTab?.('overview')}
          style={[
            styles.centerCluster,
            {
              backgroundColor: isDark ? 'rgba(14, 165, 233, 0.10)' : 'rgba(240, 249, 255, 0.85)',
              borderColor: isDark ? theme.colors.cardBorder : '#e0f2fe'
            }
          ]}
        >
          <View style={styles.avatarWrapper}>
            <View
              style={[
                styles.avatarRing,
                {
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primaryLight
                }
              ]}
            >
              <Image
                source={doctorAvatar}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            </View>
            <View style={[styles.dotBadge, { backgroundColor: theme.colors.headerBg }]}>
              <VitalPulseDot color={theme.colors.pulse} size={5.5} />
            </View>
          </View>

          <Text
            style={[styles.title, { color: theme.colors.text }]}
            numberOfLines={1}
          >
            {title || 'Dr. Shiva Singh'}
          </Text>
        </TouchableOpacity>

        {/* Right: Hamburger Drawer Trigger */}
        <View style={[styles.sideSlot, styles.rightAlign]}>
          {nav?.openMenu ? (
            <AnimatedScaleButton
              onPress={nav.openMenu}
              scaleTo={0.92}
              style={[
                styles.hamburgerBtn,
                {
                  backgroundColor: theme.colors.primaryLight,
                  borderColor: isDark ? theme.colors.cardBorder : '#bae6fd'
                }
              ]}
            >
              <View style={styles.hamburgerLines}>
                <View style={[styles.hLine, { backgroundColor: theme.colors.primaryDark, width: 16 }]} />
                <View style={[styles.hLine, { backgroundColor: theme.colors.primary, width: 11 }]} />
                <View style={[styles.hLine, { backgroundColor: theme.colors.primaryDark, width: 16 }]} />
              </View>
              {totalBadges > 0 && (
                <View style={styles.menuBadge}>
                  <Text style={styles.menuBadgeText}>
                    {totalBadges > 9 ? '9+' : totalBadges}
                  </Text>
                </View>
              )}
            </AnimatedScaleButton>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4
  },
  mainRow: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  sideSlot: {
    width: 42,
    height: 42,
    justifyContent: 'center'
  },
  rightAlign: {
    alignItems: 'flex-end'
  },
  centerCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    gap: 9,
    maxWidth: 250,
    alignSelf: 'center'
  },
  avatarWrapper: {
    position: 'relative'
  },
  avatarRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.8,
    overflow: 'hidden',
    position: 'relative'
  },
  avatarImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '150%'
  },
  dotBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 11,
    height: 11,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.25,
    flexShrink: 1
  },
  hamburgerBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  hamburgerLines: {
    gap: 4.2,
    alignItems: 'flex-end'
  },
  hLine: {
    height: 2.2,
    borderRadius: 2
  },
  menuBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ef4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff'
  },
  menuBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '900'
  }
});
