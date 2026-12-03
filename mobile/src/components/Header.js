import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { VitalPulseDot, ClinicalCrossIcon, AnimatedScaleButton } from './MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

export default function Header({ title, subtitle, engine = 'firebase-firestore' }) {
  const { theme, isDark } = useTheme();
  const nav = useAppNavigation();

  const isFirestore = engine === 'firebase-firestore' || engine === 'Firebase Firestore (Cloud)';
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
      {/* Subtle Top Medical Accent Line */}
      <View style={[styles.topAccentBar, { backgroundColor: theme.colors.primary }]} />

      {/* Main Navigation Row: Avatar + Title/Subtitle + Hamburger Button */}
      <View style={styles.mainRow}>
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

        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
            {title || 'Dr Shiva Singh'}
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: theme.colors.primary }
            ]}
            numberOfLines={1}
          >
            {subtitle || 'Critical Care Portal'}
          </Text>
        </View>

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

      {/* Bottom Compact Clinical Telemetry Bar */}
      <View
        style={[
          styles.statusStrip,
          {
            backgroundColor: theme.colors.surfaceHighlight,
            borderTopColor: theme.colors.cardBorder
          }
        ]}
      >
        <View style={styles.stripLeft}>
          <View
            style={[
              styles.icuPill,
              {
                backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
                borderColor: isDark ? '#10b981' : '#a7f3d0'
              }
            ]}
          >
            <ClinicalCrossIcon size={10} color="#ffffff" bg={theme.colors.accent} />
            <Text style={[styles.icuText, { color: isDark ? '#6ee7b7' : '#047857' }]}>
              ICU
            </Text>
          </View>
          <Text style={[styles.portalLabel, { color: theme.colors.textMuted }]} numberOfLines={1}>
            Dr. Shiva Admin
          </Text>
        </View>

        <View style={styles.stripRight}>
          <View
            style={[
              styles.engineBadge,
              {
                backgroundColor: isFirestore
                  ? (isDark ? '#451a03' : '#fef3c7')
                  : (isDark ? '#0c2b45' : '#e0f2fe'),
                borderColor: isFirestore ? '#f59e0b' : '#38bdf8'
              }
            ]}
          >
            <Text
              style={[
                styles.engineText,
                {
                  color: isFirestore
                    ? (isDark ? '#fbbf24' : '#b45309')
                    : (isDark ? '#38bdf8' : '#0369a1')
                }
              ]}
            >
              {isFirestore ? '🔥 Firestore' : '📁 LowDB'}
            </Text>
          </View>

          <View style={styles.liveTag}>
            <VitalPulseDot color={theme.colors.pulse} size={5.5} />
            <Text style={[styles.liveText, { color: theme.colors.success }]}>Live</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3
  },
  topAccentBar: {
    height: 2.5,
    width: '100%'
  },
  mainRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 11,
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
    marginLeft: 12,
    marginRight: 10,
    justifyContent: 'center'
  },
  title: {
    fontSize: 17.5,
    fontWeight: '800',
    letterSpacing: -0.3
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2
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
    gap: 4.5,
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
  },
  statusStrip: {
    paddingHorizontal: 16,
    paddingVertical: 6.5,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  stripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  icuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.8
  },
  icuText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4
  },
  portalLabel: {
    fontSize: 10.5,
    fontWeight: '600'
  },
  stripRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  engineBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.8
  },
  engineText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.2
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700'
  }
});
