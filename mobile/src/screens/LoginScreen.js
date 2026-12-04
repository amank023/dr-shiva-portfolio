import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Image,
  Animated,
  Easing
} from 'react-native';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usePortfolioContent } from '../context/ContentContext';
import { getStoredApiUrl, setStoredApiUrl } from '../services/storage';
import { PRESET_ENDPOINTS, getDefaultApiUrl } from '../config/apiConfig';
import { checkHealth, autoDiscoverWorkingUrl } from '../services/api';
import {
  AnimatedScaleButton,
  EcgMonitorBar,
  VitalPulseDot,
  ClinicalCrossIcon
} from '../components/MedicalUI';

const defaultDoctorAvatar = require('../../assets/doctor.jpg');

export default function LoginScreen() {
  const { login } = useAuth();
  const cms = usePortfolioContent();
  const doctorName = cms?.doctorName || 'Dr. Shiva Singh';
  const doctorSpecialty = cms?.doctorSpecialty || 'Critical Care Specialist';
  const doctorDegrees = cms?.doctorDegrees || 'MBBS, B.Sc. CCM';
  const doctorRegNo = cms?.doctorRegNo || '79855';
  const doctorPhotoSource = cms?.doctorPhotoSource || defaultDoctorAvatar;
  const { theme } = useTheme();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(false);

  // Server settings modal
  const [modalVisible, setModalVisible] = useState(false);
  const [apiUrl, setApiUrl] = useState(() => getDefaultApiUrl());
  const [pingStatus, setPingStatus] = useState(null);
  const [pinging, setPinging] = useState(false);

  // Animations
  const haloScale = useRef(new Animated.Value(1)).current;
  const cardSlide = useRef(new Animated.Value(20)).current;
  const cardFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardFade, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(cardSlide, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloScale, {
          toValue: 1.07,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(haloScale, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [haloScale, cardFade, cardSlide]);

  useEffect(() => {
    (async () => {
      const current = await getStoredApiUrl();
      setApiUrl(current);
      // Auto-probe active endpoint in background
      try {
        const working = await autoDiscoverWorkingUrl();
        if (working) setApiUrl(working);
      } catch (_) {}
    })();
  }, []);

  const handleAutoDetect = async () => {
    setPinging(true);
    setPingStatus({ state: 'testing', message: 'Scanning USB, Wi-Fi & loopback endpoints...' });
    try {
      const working = await autoDiscoverWorkingUrl();
      setApiUrl(working);
      const res = await checkHealth();
      setPingStatus({
        state: 'ok',
        message: `Connected to ${working}! Engine: ${res.database || 'Firestore Cloud'}`
      });
    } catch (err) {
      setPingStatus({
        state: 'error',
        message: `Auto-detect failed: ${err.message}`
      });
    } finally {
      setPinging(false);
    }
  };

  const handleLogin = async () => {
    if (!password.trim()) {
      Alert.alert('Required', 'Please enter your admin security password.');
      return;
    }

    try {
      setLoading(true);
      await login(password);
    } catch (err) {
      Alert.alert(
        'Authentication Error',
        err.message || 'Incorrect password. Check your server connection in Settings below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async (testUrl) => {
    const target = testUrl || apiUrl;
    try {
      setPinging(true);
      setPingStatus({ state: 'testing', message: 'Testing backend connection...' });
      await setStoredApiUrl(target);
      const res = await checkHealth();
      setPingStatus({
        state: 'ok',
        message: `Connected successfully! Engine: ${res.database || 'Firebase Cloud Firestore'}`
      });
    } catch (err) {
      setPingStatus({
        state: 'error',
        message: `Connection failed: ${err.message}`
      });
    } finally {
      setPinging(false);
    }
  };

  const selectPreset = async (preset) => {
    setApiUrl(preset.url);
    await handleTestConnection(preset.url);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} backgroundColor={theme.colors.background} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Clinical Medical Header Area */}
        <View style={styles.headerArea}>
          <View style={styles.avatarContainer}>
            <Animated.View
              style={[
                styles.avatarGlow,
                {
                  backgroundColor: theme.colors.primaryLight,
                  borderColor: `${theme.colors.primary}40`,
                  transform: [{ scale: haloScale }]
                }
              ]}
            />
            <View style={[styles.avatarBox, { borderColor: theme.colors.primary }]}>
              <Image source={doctorPhotoSource} style={styles.avatarImage} resizeMode="cover" />
            </View>
            <View style={[styles.badgeOverlay, { backgroundColor: theme.colors.background }]}>
              <ClinicalCrossIcon size={20} color="#ffffff" bg={theme.colors.accent} />
            </View>
          </View>

          <View style={[styles.portalPill, { backgroundColor: theme.colors.primaryLight, borderColor: `${theme.colors.primary}50` }]}>
            <VitalPulseDot color={theme.colors.pulse} size={6} />
            <Text style={[styles.portalPillText, { color: theme.colors.primary }]}>
              CLINICAL COMMAND PORTAL
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
            {doctorName}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            {doctorDegrees} · {doctorSpecialty}
          </Text>

          <View style={[styles.ecgBanner, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
            <EcgMonitorBar
              label="ENCRYPTED ADMIN GATEWAY"
              accentColor={theme.colors.accent}
              trackColor={theme.colors.surfaceHighlight}
              textColor={theme.colors.textSecondary}
            />
          </View>
        </View>

        {/* Animated Card Form */}
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.cardBorder,
              opacity: cardFade,
              transform: [{ translateY: cardSlide }]
            }
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
              SECURITY MASTER KEY
            </Text>
            <Text style={[styles.regTag, { color: theme.colors.accent }]}>
              Reg #{doctorRegNo}
            </Text>
          </View>

          <View
            style={[
              styles.inputRow,
              {
                backgroundColor: theme.colors.inputBg,
                borderColor: isFocused ? theme.colors.primary : theme.colors.inputBorder,
                borderWidth: isFocused ? 1.5 : 1
              }
            ]}
          >
            <TextInput
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Enter doctor master key…"
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.input, { color: theme.colors.text }]}
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity onPress={() => setShowPassword(p => !p)} style={styles.eyeBtn}>
              <Text style={{ fontSize: 16 }}>{showPassword ? '👁️' : '🔒'}</Text>
            </TouchableOpacity>
          </View>

          <AnimatedScaleButton
            style={[styles.loginBtn, { backgroundColor: theme.colors.primary }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.loginBtnText}>Unlock Clinical Dashboard →</Text>
            )}
          </AnimatedScaleButton>
        </Animated.View>

        {/* Server Endpoint Bar */}
        <AnimatedScaleButton
          style={[styles.serverBar, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}
          onPress={() => setModalVisible(true)}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.serverLabel, { color: theme.colors.textMuted }]}>
              BACKEND ENDPOINT:
            </Text>
            <Text numberOfLines={1} style={[styles.serverUrl, { color: theme.colors.textSecondary }]}>
              {apiUrl || 'Not configured'}
            </Text>
          </View>
          <View style={[styles.configBadge, { backgroundColor: theme.colors.primaryLight }]}>
            <Text style={[styles.serverConfigBtn, { color: theme.colors.primary }]}>
              Configure ⚙️
            </Text>
          </View>
        </AnimatedScaleButton>
      </ScrollView>

      {/* Backend Settings Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Backend Connection Setup
            </Text>
            <Text style={[styles.modalSub, { color: theme.colors.textMuted }]}>
              Select where Dr. Shiva's backend is running:
            </Text>

            {(PRESET_ENDPOINTS || []).map(p => {
              const isSelected = apiUrl === p.url;
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.presetItem,
                    {
                      backgroundColor: isSelected ? theme.colors.primaryLight : theme.colors.surfaceHighlight,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.cardBorder
                    }
                  ]}
                  onPress={() => selectPreset(p)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.presetName, { color: theme.colors.text }]}>{p.name}</Text>
                    <Text style={[styles.presetUrl, { color: theme.colors.textMuted }]}>{p.url}</Text>
                  </View>
                  {isSelected && (
                    <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>✓ Active</Text>
                  )}
                </TouchableOpacity>
              );
            })}

            <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 12 }]}>
              CUSTOM API URL:
            </Text>
            <TextInput
              value={apiUrl}
              onChangeText={setApiUrl}
              placeholder="http://192.168.1.xxx:5000/api"
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.inputCustom, { backgroundColor: theme.colors.inputBg, color: theme.colors.text, borderColor: theme.colors.inputBorder }]}
              autoCapitalize="none"
            />

            {pingStatus ? (
              <View style={[
                styles.pingBox,
                {
                  backgroundColor: pingStatus.state === 'ok'
                    ? (theme.dark ? '#064e3b' : '#dcfce7')
                    : (theme.dark ? '#7f1d1d' : '#fee2e2'),
                  borderColor: pingStatus.state === 'ok' ? '#10b981' : '#ef4444',
                  borderWidth: 1
                }
              ]}>
                <Text style={{
                  color: pingStatus.state === 'ok' ? (theme.dark ? '#6ee7b7' : '#059669') : (theme.dark ? '#fca5a5' : '#dc2626'),
                  fontSize: 12,
                  fontWeight: '700'
                }}>
                  {pingStatus.message}
                </Text>
              </View>
            ) : null}

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalTestBtn, {
                  borderColor: '#10b981',
                  backgroundColor: theme.dark ? '#064e3b' : '#dcfce7'
                }]}
                onPress={handleAutoDetect}
                disabled={pinging}
              >
                <Text style={{ color: theme.dark ? '#6ee7b7' : '#059669', fontWeight: '700', fontSize: 12 }}>⚡ Auto-Detect</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalTestBtn, { borderColor: theme.colors.primary, backgroundColor: theme.colors.surfaceHighlight }]}
                onPress={() => handleTestConnection()}
                disabled={pinging}
              >
                {pinging ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : (
                  <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 12 }}>Ping Test 🩺</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: theme.colors.primary }]}
                onPress={async () => {
                  await setStoredApiUrl(apiUrl);
                  setModalVisible(false);
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 12 }}>Save & Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    padding: 24,
    justifyContent: 'center',
    minHeight: '100%'
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 22
  },
  avatarContainer: {
    width: 102,
    height: 102,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    position: 'relative'
  },
  avatarGlow: {
    position: 'absolute',
    width: 98,
    height: 98,
    borderRadius: 34,
    borderWidth: 1.5
  },
  avatarBox: {
    width: 78,
    height: 78,
    borderRadius: 26,
    borderWidth: 2.5,
    overflow: 'hidden',
    elevation: 8
  },
  avatarImage: {
    width: '100%',
    height: '100%'
  },
  badgeOverlay: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    padding: 3,
    borderRadius: 10
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10
  },
  portalPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.9
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.6
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600'
  },
  ecgBanner: {
    width: '100%',
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1
  },
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    elevation: 5,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1
  },
  regTag: {
    fontSize: 10,
    fontWeight: '800'
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 16
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 15,
    fontWeight: '600'
  },
  eyeBtn: {
    padding: 6
  },
  loginBtn: {
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2
  },
  serverBar: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1
  },
  serverLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6
  },
  serverUrl: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2
  },
  configBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginLeft: 10
  },
  serverConfigBtn: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end'
  },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '85%'
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800'
  },
  modalSub: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16
  },
  presetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 14,
    marginBottom: 10
  },
  presetName: {
    fontSize: 13,
    fontWeight: '700'
  },
  presetUrl: {
    fontSize: 11,
    marginTop: 2
  },
  inputCustom: {
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 13,
    marginBottom: 12
  },
  pingBox: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 14
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6
  },
  modalTestBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalSaveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
