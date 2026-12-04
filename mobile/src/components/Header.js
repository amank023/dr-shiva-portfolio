import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { usePortfolioContent } from '../context/ContentContext';
import { VitalPulseDot, AnimatedScaleButton } from './MedicalUI';

const defaultDoctorAvatar = require('../../assets/doctor.jpg');

export default function Header({ title }) {
  const { theme, isDark } = useTheme();
  const nav = useAppNavigation();
  const cms = usePortfolioContent();
  const doctorName = cms?.doctorName || 'Dr. Shiva Singh';
  const doctorPhotoSource = cms?.doctorPhotoSource || defaultDoctorAvatar;

  const totalBadges = nav?.totalBadges || 0;
  const isHome = nav?.activeTab
    ? nav.activeTab === 'overview'
    : !title || title === doctorName || title.toLowerCase().includes('shiva');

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
        {/* Upper-Left Corner: Small Back Button on secondary pages; spacer on Home */}
        <View style={[styles.sideSlot, styles.leftAlign]}>
          {!isHome ? (
            <TouchableOpacity
              onPress={() => (nav?.goBack ? nav.goBack() : nav?.navigateTab?.('overview'))}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 12 }}
              accessibilityLabel="Back to previous page"
              style={[
                styles.smallBackBtn,
                {
                  backgroundColor: theme.colors.primaryLight,
                  borderColor: isDark ? theme.colors.cardBorder : '#bae6fd'
                }
              ]}
            >
              <View style={styles.backIconBox}>
                <View style={[styles.backShaft, { backgroundColor: theme.colors.primaryDark }]} />
                <View style={[styles.backArmTop, { backgroundColor: theme.colors.primaryDark }]} />
                <View style={[styles.backArmBottom, { backgroundColor: theme.colors.primaryDark }]} />
              </View>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center: Home shows Profile Picture + Name; subpages show Title only */}
        <View style={styles.centerCluster}>
          {isHome && (
            <View style={styles.avatarWrapper}>
              <View
                style={[
                  styles.avatarFrame,
                  {
                    borderColor: theme.colors.primary,
                    backgroundColor: theme.colors.primaryLight
                  }
                ]}
              >
                <Image
                  source={doctorPhotoSource}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </View>
              <View style={[styles.dotBadge, { backgroundColor: theme.colors.headerBg }]}>
                <VitalPulseDot color={theme.colors.pulse} size={5.5} />
              </View>
            </View>
          )}

          <Text
            style={[styles.title, { color: theme.colors.text }]}
            numberOfLines={1}
          >
            {isHome ? (title || doctorName) : title}
          </Text>
        </View>

        {/* Upper-Right Corner: Hamburger shown only on Home page */}
        <View style={[styles.sideSlot, styles.rightAlign]}>
          {isHome && nav?.openMenu ? (
            <AnimatedScaleButton
              onPress={nav.openMenu}
              scaleTo={0.92}
              accessibilityLabel="Open navigation menu"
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
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3
  },
  mainRow: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 11,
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
  leftAlign: {
    alignItems: 'flex-start'
  },
  rightAlign: {
    alignItems: 'flex-end'
  },
  smallBackBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  backIconBox: {
    width: 13,
    height: 11,
    justifyContent: 'center',
    position: 'relative'
  },
  backShaft: {
    width: 12,
    height: 1.9,
    borderRadius: 2,
    alignSelf: 'flex-end'
  },
  backArmTop: {
    position: 'absolute',
    left: 0,
    top: 2.3,
    width: 6.8,
    height: 1.9,
    borderRadius: 2,
    transform: [{ rotate: '-42deg' }]
  },
  backArmBottom: {
    position: 'absolute',
    left: 0,
    bottom: 2.3,
    width: 6.8,
    height: 1.9,
    borderRadius: 2,
    transform: [{ rotate: '42deg' }]
  },
  centerCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  avatarWrapper: {
    position: 'relative'
  },
  avatarFrame: {
    width: 38,
    height: 38,
    borderRadius: 9,
    borderWidth: 1.5,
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
    width: 12,
    height: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.25,
    flexShrink: 1,
    textAlign: 'center'
  },
  hamburgerBtn: {
    width: 42,
    height: 42,
    borderRadius: 11,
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
