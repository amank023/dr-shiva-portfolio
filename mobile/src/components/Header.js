import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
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
    <View style={[styles.wrapper, { backgroundColor: theme.colors.headerBg, borderBottomColor: theme.colors.cardBorder }]}>
      <View style={styles.container}>
        {/* Centered Profile Picture + Title on the Same Line */}
        <View style={styles.centerCol}>
          <View style={styles.brandRow}>
            <View style={styles.avatarWrapper}>
              <View style={[styles.avatarRing, { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }]}>
                <Image
                  source={doctorAvatar}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </View>
              <View style={[styles.dotBadge, { backgroundColor: theme.colors.headerBg }]}>
                <VitalPulseDot color={theme.colors.pulse} size={6.5} />
              </View>
            </View>

            <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
              {title || 'Dr Shiva Singh'}
            </Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={[styles.engineBadge, {
              backgroundColor: isFirestore
                ? (isDark ? '#451a03' : '#fef3c7')
                : (isDark ? '#0c2b45' : '#e0f2fe'),
              borderColor: isFirestore ? '#f59e0b' : '#38bdf8'
            }]}>
              <Text style={[styles.engineText, {
                color: isFirestore
                  ? (isDark ? '#fbbf24' : '#b45309')
                  : (isDark ? '#38bdf8' : '#0369a1')
              }]}>
                {isFirestore ? '🔥 Firestore' : '📁 LowDB'}
              </Text>
            </View>
            <View style={[
              styles.icuTag,
              {
                backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
                borderColor: isDark ? '#10b981' : '#a7f3d0'
              }
            ]}>
              <ClinicalCrossIcon size={10} color="#ffffff" bg={theme.colors.accent} />
              <Text style={[styles.icuText, { color: isDark ? '#6ee7b7' : '#047857' }]}>
                ICU
              </Text>
            </View>
          </View>

          {subtitle ? (
            <Text style={[styles.subtitle, { color: theme.colors.textMuted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Right Corner Hamburger Menu Button */}
        {nav?.openMenu ? (
          <AnimatedScaleButton
            onPress={nav.openMenu}
            scaleTo={0.92}
            style={[
              styles.hamburgerBtn,
              {
                backgroundColor: theme.colors.surfaceHighlight,
                borderColor: theme.colors.cardBorder
              }
            ]}
          >
            <View style={styles.hamburgerLines}>
              <View style={[styles.hLine, { backgroundColor: theme.colors.text, width: 18 }]} />
              <View style={[styles.hLine, { backgroundColor: theme.colors.primary, width: 13 }]} />
              <View style={[styles.hLine, { backgroundColor: theme.colors.text, width: 18 }]} />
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
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  centerCol: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 62
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  avatarWrapper: {
    position: 'relative'
  },
  avatarRing: {
    width: 44,
    height: 44,
    borderRadius: 14,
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
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    flexShrink: 1
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 10,
    gap: 6
  },
  engineBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 0.8
  },
  engineText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.2
  },
  icuTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 0.8
  },
  icuText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 5,
    textAlign: 'center'
  },
  hamburgerBtn: {
    position: 'absolute',
    right: 16,
    top: 12,
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2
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
