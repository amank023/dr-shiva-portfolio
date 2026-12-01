import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  Animated,
  Easing
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { adminChangePassword, checkHealth, autoDiscoverWorkingUrl } from '../services/api';
import { getStoredApiUrl, setStoredApiUrl } from '../services/storage';
import { API_PRESETS } from '../config/apiConfig';
import Header from '../components/Header';
import {
  FadeInSlideCard,
  ClinicalCrossIcon,
  VitalPulseDot,
  AnimatedScaleButton
} from '../components/MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

const SETTINGS_SECTIONS = [
  { key: 'password', label: 'Password', icon: '🔐' },
  { key: 'backend', label: 'Backend & Database', icon: '🌐' },
  { key: 'about', label: 'About App', icon: 'ℹ️' }
];

export default function SettingsScreen() {
  const { theme } = useTheme();

  // Active section selector: 'password' | 'backend' | 'about'
  const [activeSection, setActiveSection] = useState('password');

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Server Diagnostics State
  const [currentApiUrl, setCurrentApiUrl] = useState('');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [testingHealth, setTestingHealth] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Section content transition animation
  const sectionFade = useRef(new Animated.Value(1)).current;
  const sectionSlide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    sectionFade.setValue(0.35);
    sectionSlide.setValue(8);
    Animated.parallel([
      Animated.timing(sectionFade, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(sectionSlide, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [activeSection, sectionFade, sectionSlide]);

  useEffect(() => {
    (async () => {
      const url = await getStoredApiUrl();
      setCurrentApiUrl(url);
      setCustomUrlInput(url);
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await handleTestHealth();
    setRefreshing(false);
  };

  const handleChangePassword = async () => {
    if (!oldPassword.trim()) {
      Alert.alert('Required', 'Please enter your current password.');
      return;
    }
    if (!newPassword.trim()) {
      Alert.alert('Required', 'Please enter your new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Security Notice', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await adminChangePassword(oldPassword, newPassword);
      Alert.alert('Success', 'Admin password changed successfully.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      Alert.alert('Password Change Failed', err.message || 'Could not update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleTestHealth = async () => {
    setTestingHealth(true);
    setHealthStatus(null);
    const start = Date.now();
    try {
      const res = await checkHealth();
      const duration = Date.now() - start;
      setHealthStatus({
        ok: true,
        database: res?.database || 'Firestore Cloud',
        message: res?.message || 'API running',
        duration
      });
    } catch (err) {
      const duration = Date.now() - start;
      setHealthStatus({
        ok: false,
        message: err.message || 'Health ping failed',
        duration
      });
    } finally {
      setTestingHealth(false);
    }
  };

  const handleAutoDetect = async () => {
    setTestingHealth(true);
    setHealthStatus({
      ok: true,
      database: 'Scanning...',
      message: 'Scanning USB, Wi-Fi & loopback endpoints...',
      duration: 0
    });
    try {
      const working = await autoDiscoverWorkingUrl();
      setCurrentApiUrl(working);
      setCustomUrlInput(working);
      const start = Date.now();
      const res = await checkHealth();
      const duration = Date.now() - start;
      setHealthStatus({
        ok: true,
        database: res?.database || 'Firestore Cloud',
        message: `Auto-connected to ${working}!`,
        duration
      });
      Alert.alert('Auto-Discovery Success', `Connected to active backend:\n${working}`);
    } catch (err) {
      setHealthStatus({
        ok: false,
        message: err.message || 'Auto-discovery failed',
        duration: 0
      });
    } finally {
      setTestingHealth(false);
    }
  };

  const handleSelectPreset = async (url) => {
    try {
      await setStoredApiUrl(url);
      setCurrentApiUrl(url);
      setCustomUrlInput(url);
      setHealthStatus(null);
      Alert.alert('Endpoint Switched', `API Base URL set to:\n${url}`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleSaveCustomUrl = async () => {
    if (!customUrlInput.trim().startsWith('http')) {
      Alert.alert('Invalid URL', 'Please enter a valid HTTP or HTTPS address.');
      return;
    }
    try {
      await setStoredApiUrl(customUrlInput.trim());
      setCurrentApiUrl(customUrlInput.trim());
      setHealthStatus(null);
      Alert.alert('Custom Endpoint Saved', `API URL set to:\n${customUrlInput.trim()}`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title="Settings & Diagnostics"
        subtitle="Password, Server & App Info"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
            progressBackgroundColor={theme.colors.card}
          />
        }
      >
        {/* Doctor Identity Profile Card */}
        <FadeInSlideCard index={0}>
          <View style={[
            styles.card,
            styles.doctorCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderLeftWidth: 4,
              borderLeftColor: theme.colors.primary
            }
          ]}>
            <View style={{ position: 'relative' }}>
              <Image source={doctorAvatar} style={styles.doctorPhoto} resizeMode="cover" />
              <View style={{
                position: 'absolute',
                bottom: -3,
                right: -3,
                backgroundColor: theme.colors.surface,
                borderRadius: 10,
                padding: 2
              }}>
                <VitalPulseDot color={theme.colors.pulse} size={7} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.doctorName, { color: theme.colors.text }]}>Dr. Shiva Singh</Text>
                <ClinicalCrossIcon size={16} color="#ffffff" bg={theme.colors.accent} />
              </View>
              <Text style={[styles.doctorSpec, { color: theme.colors.primary }]}>Critical Care Specialist</Text>
              <Text style={[styles.doctorCredentials, { color: theme.colors.textMuted }]}>
                MBBS, B.Sc. CCM · Reg. No. 79855
              </Text>
            </View>
          </View>
        </FadeInSlideCard>

        {/* Settings Sections Navigation Strip */}
        <FadeInSlideCard index={1}>
          <Text style={[styles.sectionHeaderLabel, { color: theme.colors.textSecondary }]}>
            SETTINGS SECTIONS
          </Text>
          <View style={styles.sectionGrid}>
            {SETTINGS_SECTIONS.map(sec => {
              const isSelected = activeSection === sec.key;
              return (
                <AnimatedScaleButton
                  key={sec.key}
                  scaleTo={0.95}
                  onPress={() => setActiveSection(sec.key)}
                  style={[
                    styles.sectionTabCard,
                    {
                      backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border
                    }
                  ]}
                >
                  <View style={[
                    styles.sectionIconCircle,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255,255,255,0.22)'
                        : theme.colors.surfaceHighlight
                    }
                  ]}>
                    <Text style={styles.sectionTabIcon}>{sec.icon}</Text>
                  </View>
                  <Text
                    style={[
                      styles.sectionTabLabel,
                      { color: isSelected ? '#ffffff' : theme.colors.text }
                    ]}
                    numberOfLines={2}
                  >
                    {sec.label}
                  </Text>
                </AnimatedScaleButton>
              );
            })}
          </View>
        </FadeInSlideCard>

        {/* Active Section Body */}
        <Animated.View
          style={{
            opacity: sectionFade,
            transform: [{ translateY: sectionSlide }]
          }}
        >
          {/* SECTION 1: PASSWORD */}
          {activeSection === 'password' && (
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                  <Text style={{ fontSize: 16 }}>🔐</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Admin Security & Password</Text>
                  <Text style={[styles.cardSubtitle, { color: theme.colors.textMuted, marginBottom: 0 }]}>
                    Change dashboard & mobile master access password
                  </Text>
                </View>
              </View>

              <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 14 }]}>CURRENT PASSWORD</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                secureTextEntry
                placeholder="Enter current password"
                placeholderTextColor={theme.colors.textMuted}
                value={oldPassword}
                onChangeText={setOldPassword}
              />

              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>NEW PASSWORD</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                secureTextEntry
                placeholder="Enter new strong password"
                placeholderTextColor={theme.colors.textMuted}
                value={newPassword}
                onChangeText={setNewPassword}
              />

              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CONFIRM NEW PASSWORD</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                secureTextEntry
                placeholder="Re-type new password"
                placeholderTextColor={theme.colors.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />

              <AnimatedScaleButton
                style={[styles.actionBtn, { backgroundColor: theme.colors.primary }]}
                onPress={handleChangePassword}
                disabled={changingPassword}
              >
                {changingPassword ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.actionBtnText}>Update Master Password</Text>
                )}
              </AnimatedScaleButton>
            </View>
          )}

          {/* SECTION 2: BACKEND & DATABASE */}
          {activeSection === 'backend' && (
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                  <Text style={{ fontSize: 16 }}>🌐</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Backend & Database</Text>
                  <Text style={[styles.cardSubtitle, { color: theme.colors.textMuted, marginBottom: 0 }]}>
                    Select or test the active clinical server endpoint
                  </Text>
                </View>
              </View>

              <View style={[styles.currentUrlBox, { backgroundColor: theme.colors.surfaceHighlight, marginTop: 14 }]}>
                <Text style={[styles.currentUrlLabel, { color: theme.colors.textMuted }]}>ACTIVE ENDPOINT</Text>
                <Text style={[styles.currentUrlText, { color: theme.colors.primary }]}>{currentApiUrl || 'None'}</Text>
              </View>

              {/* Test Health & Auto-Detect Buttons */}
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                <AnimatedScaleButton
                  style={[
                    styles.testPingBtn,
                    {
                      flex: 1,
                      borderColor: '#10b981',
                      backgroundColor: theme.dark ? '#064e3b' : '#dcfce7'
                    }
                  ]}
                  onPress={handleAutoDetect}
                  disabled={testingHealth}
                >
                  <Text style={[styles.testPingText, { color: theme.dark ? '#6ee7b7' : '#059669', fontWeight: '700' }]}>
                    ⚡ Auto-Detect
                  </Text>
                </AnimatedScaleButton>

                <AnimatedScaleButton
                  style={[
                    styles.testPingBtn,
                    { flex: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceHighlight }
                  ]}
                  onPress={handleTestHealth}
                  disabled={testingHealth}
                >
                  {testingHealth ? (
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  ) : (
                    <Text style={[styles.testPingText, { color: theme.colors.text }]}>
                      🩺 Ping Health
                    </Text>
                  )}
                </AnimatedScaleButton>
              </View>

              {/* Health Diagnostics Output */}
              {healthStatus && (
                <View
                  style={[
                    styles.healthBox,
                    {
                      backgroundColor: healthStatus.ok
                        ? (theme.dark ? '#064e3b' : '#dcfce7')
                        : (theme.dark ? '#7f1d1d' : '#fee2e2'),
                      borderColor: healthStatus.ok ? '#10b981' : '#ef4444'
                    }
                  ]}
                >
                  <Text style={[styles.healthTitle, { color: healthStatus.ok ? (theme.dark ? '#6ee7b7' : '#059669') : (theme.dark ? '#fca5a5' : '#dc2626') }]}>
                    {healthStatus.ok ? '✅ Server Connected' : '❌ Connection Failed'}
                  </Text>
                  {healthStatus.ok ? (
                    <>
                      <Text style={[styles.healthDetail, { color: theme.colors.text }]}>
                        • DB Engine: {healthStatus.database}
                      </Text>
                      <Text style={[styles.healthDetail, { color: theme.colors.textSecondary }]}>
                        • Latency: {healthStatus.duration} ms
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.healthDetail, { color: theme.dark ? '#fca5a5' : '#dc2626' }]}>{healthStatus.message}</Text>
                  )}
                </View>
              )}

              {/* Presets List */}
              <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 10 }]}>
                SWITCH ENDPOINT PRESET:
              </Text>
              {(API_PRESETS || []).map((p, idx) => {
                const isSelected = currentApiUrl === p.url;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.presetBtn,
                      {
                        backgroundColor: isSelected ? theme.colors.primaryLight : theme.colors.surfaceHighlight,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border
                      }
                    ]}
                    onPress={() => handleSelectPreset(p.url)}
                  >
                    <View>
                      <Text style={[styles.presetLabel, { color: isSelected ? theme.colors.primary : theme.colors.text }]}>
                        {isSelected ? '✓ ' : ''}{p.name || p.label || p.id}
                      </Text>
                      <Text style={[styles.presetUrl, { color: theme.colors.textMuted }]}>{p.url}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* Custom URL Input */}
              <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 14 }]}>
                OR CUSTOM API URL:
              </Text>
              <View style={styles.customRow}>
                <TextInput
                  style={[styles.input, styles.customInput, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                  value={customUrlInput}
                  onChangeText={setCustomUrlInput}
                  placeholder="http://192.168.1.100:5000/api"
                  placeholderTextColor={theme.colors.textMuted}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={[styles.saveCustomBtn, { backgroundColor: theme.colors.primary }]}
                  onPress={handleSaveCustomUrl}
                >
                  <Text style={styles.saveCustomText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* SECTION 3: ABOUT APPLICATION */}
          {activeSection === 'about' && (
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                  <ClinicalCrossIcon size={20} color="#ffffff" bg={theme.colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.colors.text }]}>About Application</Text>
                  <Text style={[styles.cardSubtitle, { color: theme.colors.textMuted, marginBottom: 0 }]}>
                    Clinical Care Mobile Platform Specifications
                  </Text>
                </View>
              </View>

              <View style={[styles.aboutDetailsBox, { backgroundColor: theme.colors.surfaceHighlight, borderColor: theme.colors.border }]}>
                <View style={styles.aboutRow}>
                  <Text style={[styles.aboutKey, { color: theme.colors.textMuted }]}>APPLICATION</Text>
                  <Text style={[styles.aboutVal, { color: theme.colors.text }]}>Dr. Shiva Singh · Clinical Care Admin</Text>
                </View>
                <View style={[styles.aboutDivider, { backgroundColor: theme.colors.border }]} />

                <View style={styles.aboutRow}>
                  <Text style={[styles.aboutKey, { color: theme.colors.textMuted }]}>VERSION</Text>
                  <Text style={[styles.aboutVal, { color: theme.colors.primary }]}>v1.0.0 (Native Release)</Text>
                </View>
                <View style={[styles.aboutDivider, { backgroundColor: theme.colors.border }]} />

                <View style={styles.aboutRow}>
                  <Text style={[styles.aboutKey, { color: theme.colors.textMuted }]}>ARCHITECTURE</Text>
                  <Text style={[styles.aboutVal, { color: theme.colors.text }]}>
                    Pure React Native · Android Kotlin & Java
                  </Text>
                </View>
                <View style={[styles.aboutDivider, { backgroundColor: theme.colors.border }]} />

                <View style={styles.aboutRow}>
                  <Text style={[styles.aboutKey, { color: theme.colors.textMuted }]}>CLOUD ENGINE</Text>
                  <Text style={[styles.aboutVal, { color: theme.colors.success }]}>
                    Firebase Cloud Firestore
                  </Text>
                </View>
                <View style={[styles.aboutDivider, { backgroundColor: theme.colors.border }]} />

                <View style={styles.aboutRow}>
                  <Text style={[styles.aboutKey, { color: theme.colors.textMuted }]}>SPECIALTY</Text>
                  <Text style={[styles.aboutVal, { color: theme.colors.text }]}>
                    Critical Care & Internal Medicine
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16
  },
  doctorPhoto: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#0284c7'
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3
  },
  doctorSpec: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2
  },
  doctorCredentials: {
    fontSize: 11,
    marginTop: 2
  },
  sectionHeaderLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 8
  },
  sectionGrid: {
    flexDirection: 'row',
    gap: 8
  },
  sectionTabCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2
  },
  sectionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },
  sectionTabIcon: {
    fontSize: 17
  },
  sectionTabLabel: {
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 14
  },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  cardIconPill: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2
  },
  cardSubtitle: {
    fontSize: 11.5,
    marginBottom: 12
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
    marginTop: 10
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14
  },
  actionBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800'
  },
  currentUrlBox: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 10
  },
  currentUrlLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5
  },
  currentUrlText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2
  },
  testPingBtn: {
    paddingVertical: 11,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center'
  },
  testPingText: {
    fontSize: 13,
    fontWeight: '600'
  },
  healthBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10
  },
  healthTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4
  },
  healthDetail: {
    fontSize: 12,
    marginTop: 2
  },
  presetBtn: {
    padding: 11,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 6
  },
  presetLabel: {
    fontSize: 13,
    fontWeight: '700'
  },
  presetUrl: {
    fontSize: 11,
    marginTop: 2
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center'
  },
  customInput: {
    flex: 1
  },
  saveCustomBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10
  },
  saveCustomText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700'
  },
  aboutDetailsBox: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14
  },
  aboutRow: {
    paddingVertical: 6
  },
  aboutKey: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2
  },
  aboutVal: {
    fontSize: 13.5,
    fontWeight: '700'
  },
  aboutDivider: {
    height: 1,
    marginVertical: 4
  }
});
