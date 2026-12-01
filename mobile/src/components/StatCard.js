import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { AnimatedScaleButton, FadeInSlideCard, AnimatedCounter } from './MedicalUI';

export default function StatCard({
  title,
  value,
  suffix = '',
  subtitle,
  icon,
  color,
  badge,
  onPress,
  index = 0,
  compact = false
}) {
  const { theme } = useTheme();
  const accent = color || theme.colors.primary;

  return (
    <FadeInSlideCard index={index} delayStep={65} style={compact ? styles.compactOuter : null}>
      <AnimatedScaleButton
        onPress={onPress}
        disabled={!onPress}
        scaleTo={0.96}
        style={[
          styles.card,
          compact && styles.compactCard,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.cardBorder
          }
        ]}
      >
        {/* Top Colored Clinical Telemetry Strip */}
        <View style={[styles.topStrip, { backgroundColor: accent }]} />

        <View style={styles.topRow}>
          <View style={[styles.iconBox, { backgroundColor: `${accent}20`, borderColor: `${accent}40` }]}>
            <Text style={{ fontSize: compact ? 15 : 17 }}>{icon || '📊'}</Text>
          </View>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: theme.colors.warningLight, borderColor: theme.colors.warning }]}>
              <Text style={[styles.badgeText, { color: theme.colors.warning }]}>
                {badge}
              </Text>
            </View>
          ) : (
            <View style={[styles.arrowPill, { backgroundColor: theme.colors.surfaceHighlight }]}>
              <Text style={[styles.arrowText, { color: theme.colors.textMuted }]}>›</Text>
            </View>
          )}
        </View>

        <Text style={[styles.title, { color: theme.colors.textMuted }]} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>

        <View style={styles.midRow}>
          <AnimatedCounter
            value={value ?? 0}
            suffix={suffix}
            style={[styles.value, compact && styles.compactValue, { color: accent }]}
          />
        </View>

        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </AnimatedScaleButton>
    </FadeInSlideCard>
  );
}

const styles = StyleSheet.create({
  compactOuter: {
    flex: 1
  },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative'
  },
  compactCard: {
    padding: 14,
    marginBottom: 0
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3.5
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 2
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  arrowPill: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  arrowText: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18
  },
  title: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 4
  },
  midRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4
  },
  value: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.8
  },
  compactValue: {
    fontSize: 25
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.8
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800'
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500'
  }
});
