import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Image,
  Animated,
  Easing
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { getContent, updateContent, resetContent } from '../services/api';
import Header from '../components/Header';
import {
  AnimatedScaleButton,
  FadeInSlideCard,
  CompactMenuList,
  SubViewBackBar
} from '../components/MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

const CMS_SECTIONS = [
  { key: 'profile', label: 'Doctor Profile', icon: '👨‍⚕️' },
  { key: 'clinic', label: 'Clinic & OPD Details', icon: '🏥' },
  { key: 'biographies', label: 'Doctor Biographies', icon: '📝' }
];

export default function ContentScreen() {
  const { theme } = useTheme();
  const nav = useAppNavigation();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  // null = main CMS menu (no form shown); 'profile' | 'clinic' | 'biographies' = dedicated section view
  const [activeSection, setActiveSection] = useState(null);
  const activeSectionRef = useRef(null);

  const openSection = useCallback((key) => {
    activeSectionRef.current = key;
    setActiveSection(key);
  }, []);

  const goBackToMenu = useCallback(() => {
    activeSectionRef.current = null;
    setActiveSection(null);
  }, []);

  useEffect(() => {
    if (!nav?.registerSubBackHandler) return;
    return nav.registerSubBackHandler(() => {
      if (activeSectionRef.current !== null) {
        goBackToMenu();
        return true;
      }
      return false;
    });
  }, [nav, goBackToMenu]);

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

  // Form State
  const [profile, setProfile] = useState({
    photo: '/doctor.jpg',
    name: '',
    specialty: '',
    tagline: '',
    degrees: '',
    regNo: '',
    phone: '',
    email: '',
    location: '',
    address: '',
    hours: '',
    googleMeetLink: '',
    heroBio: '',
    aboutBio: ''
  });

  const fetchSiteContent = async () => {
    try {
      const data = await getContent();
      setContent(data);
      if (data && data.profile) {
        setProfile({
          photo: data.profile.photo || '/doctor.jpg',
          name: data.profile.name || '',
          specialty: data.profile.specialty || '',
          tagline: data.profile.tagline || '',
          degrees: data.profile.degrees || '',
          regNo: data.profile.regNo || '',
          phone: data.profile.phone || '',
          email: data.profile.email || '',
          location: data.profile.location || '',
          address: data.profile.address || '',
          hours: data.profile.hours || '',
          googleMeetLink: data.profile.googleMeetLink || '',
          heroBio: data.profile.heroBio || '',
          aboutBio: data.profile.aboutBio || ''
        });
      }
    } catch (err) {
      console.warn('Failed to load content:', err.message);
      Alert.alert('Load Error', err.message || 'Could not load site content.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSiteContent();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSiteContent();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...(content || {}),
        profile: {
          ...(content?.profile || {}),
          ...profile
        }
      };
      await updateContent(payload);
      Alert.alert('Content Saved', 'Website profile and clinical details updated successfully.');
      fetchSiteContent();
    } catch (err) {
      Alert.alert('Save Error', err.message || 'Could not update website content.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Content',
      'Are you sure you want to reset all website content to original clinic defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset to Defaults',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await resetContent();
              Alert.alert('Reset Complete', 'Default website content restored.');
              fetchSiteContent();
            } catch (err) {
              Alert.alert('Error', err.message || 'Could not reset content.');
            } finally {
              setSaving(false);
            }
          }
        }
      ]
    );
  };

  const getHeaderSubtitle = () => {
    if (activeSection === 'profile') return 'Doctor Profile & Credentials';
    if (activeSection === 'clinic') return 'Clinic & OPD Details';
    if (activeSection === 'biographies') return 'Doctor Biographies';
    return 'Profile, OPD Details & Bios';
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title="Website CMS"
        subtitle={getHeaderSubtitle()}
      />

      {loading ? (
        <View style={styles.loaderCenter}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loaderText, { color: theme.colors.textSecondary }]}>Loading website details...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.contentScroll}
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
          {/* Animated View Transition */}
          <Animated.View
            style={{
              opacity: sectionFade,
              transform: [{ translateY: sectionSlide }]
            }}
          >
            {/* MAIN CMS MENU (Only 3 compact items; no forms auto-rendered) */}
            {activeSection === null && (
              <FadeInSlideCard index={0}>
                <Text style={[styles.sectionSelectorLabel, { color: theme.colors.textSecondary }]}>
                  CMS MENU
                </Text>
                <CompactMenuList
                  items={CMS_SECTIONS}
                  onSelect={openSection}
                  theme={theme}
                />
              </FadeInSlideCard>
            )}

            {/* Section 1: Doctor Profile */}
            {activeSection === 'profile' && (
              <View>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Doctor Profile"
                  theme={theme}
                />
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 18 }}>👨‍⚕️</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Doctor Profile</Text>
                      <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
                        Personal identity & medical credentials
                      </Text>
                    </View>
                  </View>

                  {/* Profile Photo Preview & Edit */}
                  <View style={styles.photoContainer}>
                    <Image
                      source={profile.photo && profile.photo.startsWith('http') ? { uri: profile.photo } : doctorAvatar}
                      style={styles.doctorPhotoThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 0 }]}>PROFILE PHOTO URL</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                        value={profile.photo || '/doctor.jpg'}
                        onChangeText={t => setProfile(p => ({ ...p, photo: t }))}
                        placeholder="/doctor.jpg or https://..."
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>FULL NAME</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.name}
                    onChangeText={t => setProfile(p => ({ ...p, name: t }))}
                    placeholder="e.g. Dr. Shiva Singh"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>SPECIALTY</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.specialty}
                    onChangeText={t => setProfile(p => ({ ...p, specialty: t }))}
                    placeholder="e.g. Critical Care Specialist"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>TAGLINE / SUBTITLE</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.tagline}
                    onChangeText={t => setProfile(p => ({ ...p, tagline: t }))}
                    placeholder="e.g. Critical Care & Internal Medicine · Lucknow"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>REGISTRATION NO.</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                        value={profile.regNo}
                        onChangeText={t => setProfile(p => ({ ...p, regNo: t }))}
                        placeholder="e.g. 79855"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>DEGREES SUMMARY</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                        value={profile.degrees}
                        onChangeText={t => setProfile(p => ({ ...p, degrees: t }))}
                        placeholder="e.g. MBBS, B.Sc. CCM"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Section 2: Clinic & OPD Details */}
            {activeSection === 'clinic' && (
              <View>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Clinic & OPD Details"
                  theme={theme}
                />
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 18 }}>🏥</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Clinic & OPD Details</Text>
                      <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
                        Timings, consultation links, & contact
                      </Text>
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>PRIMARY PHONE</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                        value={profile.phone}
                        onChangeText={t => setProfile(p => ({ ...p, phone: t }))}
                        placeholder="+91-9889527343"
                        placeholderTextColor={theme.colors.textMuted}
                        keyboardType="phone-pad"
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CLINIC EMAIL</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                        value={profile.email}
                        onChangeText={t => setProfile(p => ({ ...p, email: t }))}
                        placeholder="askdrshivasingh@gmail.com"
                        placeholderTextColor={theme.colors.textMuted}
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>OPD HOURS / TIMINGS</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.hours}
                    onChangeText={t => setProfile(p => ({ ...p, hours: t }))}
                    placeholder="e.g. Mon–Sat · 9:00 AM – 12:00 PM & 4:00 PM – 7:00 PM"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>GOOGLE MEET CONSULTATION ROOM URL</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.googleMeetLink}
                    onChangeText={t => setProfile(p => ({ ...p, googleMeetLink: t }))}
                    placeholder="https://meet.google.com/shv-care-meet"
                    placeholderTextColor={theme.colors.textMuted}
                    autoCapitalize="none"
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CLINIC ADDRESS</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.address}
                    onChangeText={t => setProfile(p => ({ ...p, address: t }))}
                    placeholder="e.g. Sahara City Homes, IIM Road, Lucknow"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>
              </View>
            )}

            {/* Section 3: Doctor Biographies */}
            {activeSection === 'biographies' && (
              <View>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Doctor Biographies"
                  theme={theme}
                />
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 18 }}>📝</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Doctor Biographies</Text>
                      <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
                        Website summary and detailed clinical bio
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>HERO / INTRO SUMMARY</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.heroBio}
                    onChangeText={t => setProfile(p => ({ ...p, heroBio: t }))}
                    multiline
                    numberOfLines={4}
                    placeholder="Brief tagline for the top of the webpage..."
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>FULL CLINICAL ABOUT BIO</Text>
                  <TextInput
                    style={[styles.input, styles.largeTextArea, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    value={profile.aboutBio}
                    onChangeText={t => setProfile(p => ({ ...p, aboutBio: t }))}
                    multiline
                    numberOfLines={6}
                    placeholder="Comprehensive clinical background, NABH accreditations, and achievements..."
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>
              </View>
            )}
          </Animated.View>

          {/* Save & Reset Bottom Action Buttons (only shown inside active section form) */}
          {activeSection !== null && (
            <View style={styles.btnRow}>
              <AnimatedScaleButton
                style={[styles.resetButton, { borderColor: '#ef4444' }]}
                onPress={handleReset}
                disabled={saving}
              >
                <Text style={styles.resetButtonText}>↺ Restore Defaults</Text>
              </AnimatedScaleButton>

              <AnimatedScaleButton
                style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.saveButtonText}>💾 Save All Changes</Text>
                )}
              </AnimatedScaleButton>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  loaderCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14
  },
  contentScroll: {
    padding: 16,
    paddingBottom: 40,
    gap: 14
  },
  sectionSelectorLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 8
  },
  sectionCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2
  },
  photoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 8
  },
  doctorPhotoThumb: {
    width: 58,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#0284c7'
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(150, 150, 150, 0.2)'
  },
  cardIconPill: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800'
  },
  sectionSubtitle: {
    fontSize: 11.5,
    marginTop: 2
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top'
  },
  largeTextArea: {
    minHeight: 130,
    textAlignVertical: 'top'
  },
  row: {
    flexDirection: 'row',
    gap: 10
  },
  col: {
    flex: 1
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
    marginBottom: 16
  },
  resetButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  resetButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700'
  },
  saveButton: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700'
  }
});
