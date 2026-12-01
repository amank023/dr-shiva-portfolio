import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { VitalPulseDot, ClinicalCrossIcon } from './MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

export default function Header({ title, subtitle, engine = 'firebase-firestore' }) {
  const { theme, isDark } = useTheme();

  const isFirestore = engine === 'firebase-firestore' || engine === 'Firebase Firestore (Cloud)';

  return (
    <View style={[styles.wrapper, { backgroundColor: theme.colors.headerBg, borderBottomColor: theme.colors.cardBorder }]}>
      <View style={styles.container}>
        <View style={styles.leftRow}>
          <View style={styles.avatarWrapper}>
            <View style={[styles.avatarRing, { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight }]}>
              <Image
                source={doctorAvatar}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            </View>
            <View style={[styles.dotBadge, { backgroundColor: theme.colors.headerBg }]}>
              <VitalPulseDot color={theme.colors.pulse} size={7} />
            </View>
          </View>

          <View style={styles.titleCol}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
                {title || 'Dr. Shiva Singh'}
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
              {subtitle ? (
                <Text style={[styles.subtitle, { color: theme.colors.textMuted }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Live Clinical Duty Pill */}
        <View style={[
          styles.dutyPill,
          {
            backgroundColor: isDark ? '#064e3b' : '#ecfdf5',
            borderColor: isDark ? '#10b981' : '#a7f3d0'
          }
        ]}>
          <ClinicalCrossIcon size={14} color="#ffffff" bg={theme.colors.accent} />
          <Text style={[styles.dutyText, { color: isDark ? '#6ee7b7' : '#047857' }]}>
            ICU
          </Text>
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
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 12
  },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 2,
    overflow: 'hidden'
  },
  avatarImage: {
    width: '100%',
    height: '100%'
  },
  dotBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  titleCol: {
    flex: 1,
    justifyContent: 'center'
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    gap: 6
  },
  engineBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 0.8
  },
  engineText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1
  },
  dutyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1
  },
  dutyText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6
  }
});
