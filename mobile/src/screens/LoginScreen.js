import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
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
import { autoDiscoverWorkingUrl } from '../services/api';
import { AnimatedScaleButton } from '../components/MedicalUI';

const defaultDoctorAvatar = require('../../assets/doctor.jpg');

export default function LoginScreen() {
  const { login } = useAuth();
  const cms = usePortfolioContent();
  const doctorName = cms?.doctorName || 'Dr. Shiva Singh';
  const doctorPhotoSource = cms?.doctorPhotoSource || defaultDoctorAvatar;
  const { theme } = useTheme();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(false);

  const cardSlide = useRef(new Animated.Value(18)).current;
  const cardFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardFade, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(cardSlide, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [cardFade, cardSlide]);

  useEffect(() => {
    autoDiscoverWorkingUrl().catch(() => {});
  }, []);

  const handleLogin = async () => {
    if (!password.trim()) {
      Alert.alert('Required', 'Please enter your admin password.');
      return;
    }

    try {
      setLoading(true);
      await login(password);
    } catch (err) {
      Alert.alert(
        'Authentication Error',
        err.message || 'Incorrect password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <StatusBar
        barStyle={theme.dark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Identity Header: Profile Picture -> Name -> Title */}
        <View style={styles.headerArea}>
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

          <Text style={[styles.doctorName, { color: theme.colors.text }]} numberOfLines={1}>
            {doctorName}
          </Text>

          <Text style={[styles.portalTitle, { color: theme.colors.primary }]}>
            Clinical Command Portal
          </Text>
        </View>

        {/* Password Unlock Card */}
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
          <View style={styles.cardTitleWrap}>
            <Text style={[styles.cardHeading, { color: theme.colors.text }]}>
              Admin Login
            </Text>
            <View style={[styles.cardAccentBar, { backgroundColor: theme.colors.primary }]} />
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
            <View style={styles.inputSpacer} />
            <TextInput
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Enter password"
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
              <Text style={styles.loginBtnText}>Login</Text>
            )}
          </AnimatedScaleButton>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    flexGrow: 1
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 26,
    width: '100%'
  },
  avatarFrame: {
    width: 88,
    height: 88,
    borderRadius: 18,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14
  },
  avatarImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '150%'
  },
  doctorName: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center'
  },
  portalTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 5,
    letterSpacing: 0.3,
    textAlign: 'center'
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10
  },
  cardTitleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.2,
    textAlign: 'center'
  },
  cardAccentBar: {
    width: 38,
    height: 3.5,
    borderRadius: 2,
    marginTop: 5
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 14
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center'
  },
  inputSpacer: {
    width: 32
  },
  eyeBtn: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6
  },
  loginBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800'
  }
});
