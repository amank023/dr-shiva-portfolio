import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { VitalPulseDot, AnimatedScaleButton } from './MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

export default function Header({ title, subtitle }) {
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
        {/* Left: Doctor Avatar (Tap to return to Overview) */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => nav?.navigateTab?.('overview')}
          style={styles.avatarWrapper}
        >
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
            <VitalPulseDot color={theme.colors.pulse} size={6.5} />
          </View>
        </TouchableOpacity>

        {/* Middle: Clean Title & Specialty/Screen Subtitle */}
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
            {title || 'Dr Shiva Singh'}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: theme.colors.primary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Right: Refined Hamburger Drawer Trigger */}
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
              <View style={[styles.hLine, { backgroundColor: theme.colors.primaryDark, width: 17 }]} />
              <View style={[styles.hLine, { backgroundColor: theme.colors.primary, width: 12 }]} />
              <View style={[styles.hLine, { backgroundColor: theme.colors.primaryDark, width: 17 }]} />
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
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4
  },
  mainRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center'
  },
  avatarWrapper: {
    position: 'relative'
  },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 2,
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
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center'
  },
  titleCol: {
    flex: 1,
    marginLeft: 13,
    marginRight: 10,
    justifyContent: 'center'
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2
  },
  hamburgerBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  hamburgerLines: {
    gap: 4.5,
    alignItems: 'flex-end'
  },
  hLine: {
    height: 2.3,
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
