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
  TouchableOpacity,
  Animated,
  Easing,
  NativeModules
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { useAppNavigation } from '../context/NavigationContext';
import { usePortfolioContent, resolveDoctorPhotoSource } from '../context/ContentContext';
import { getContent, updateContent, resetContent } from '../services/api';
import Header from '../components/Header';
import {
  AnimatedScaleButton,
  FadeInSlideCard,
  CompactMenuList,
  SubViewBackBar
} from '../components/MedicalUI';

const doctorAvatar = require('../../assets/doctor.jpg');

const SKILL_CATEGORIES = ['Procedures', 'Emergency', 'Diagnostics', 'Administration'];

export default function ContentScreen({ resetKey = 0 }) {
  const { theme } = useTheme();
  const nav = useAppNavigation();
  const cms = usePortfolioContent();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  // null = main CMS menu (no form shown); 'profile' | 'experience' | 'skills' | 'education' | 'achievements'
  const [activeSection, setActiveSection] = useState(null);
  const activeSectionRef = useRef(null);

  const openSection = useCallback((key) => {
    activeSectionRef.current = key;
    setActiveSection(key);
  }, []);

  const handlePickProfilePhoto = useCallback(async () => {
    const nativeMod = NativeModules.ClinicalNativeModule;
    if (!nativeMod || typeof nativeMod.pickImage !== 'function') {
      Alert.alert(
        'Rebuild Required',
        'Device gallery picker requires reinstalling the native Android app build.'
      );
      return;
    }
    setPickingPhoto(true);
    try {
      const res = await nativeMod.pickImage();
      if (res && !res.cancelled && res.dataUri) {
        setProfile((p) => ({ ...p, photo: res.dataUri }));
        if (typeof nativeMod.showToast === 'function') {
          nativeMod.showToast('Picture selected! Tap Save All Changes to publish.');
        }
      }
    } catch (err) {
      Alert.alert('Upload Failed', err?.message || 'Unable to read selected image from device.');
    } finally {
      setPickingPhoto(false);
    }
  }, []);

  const goBackToMenu = useCallback(() => {
    activeSectionRef.current = null;
    setActiveSection(null);
  }, []);

  useEffect(() => {
    goBackToMenu();
  }, [resetKey, goBackToMenu]);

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

  // Full 5-Component CMS Form State (mirrors web ContentTab.jsx)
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
    aboutBio: '',
    stats: []
  });
  const [experience, setExperience] = useState([]);
  const [skills, setSkills] = useState([]);
  const [education, setEducation] = useState([]);
  const [achievements, setAchievements] = useState([]);

  const applyServerContent = useCallback((data) => {
    setContent(data);
    cms?.applyContent?.(data);
    if (data?.profile) {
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
        aboutBio: data.profile.aboutBio || '',
        stats: Array.isArray(data.profile.stats) ? data.profile.stats : []
      });
    }
    setExperience(Array.isArray(data?.experience) ? data.experience : []);
    setSkills(Array.isArray(data?.skills) ? data.skills : []);
    setEducation(Array.isArray(data?.education) ? data.education : []);
    setAchievements(Array.isArray(data?.achievements) ? data.achievements : []);
  }, []);

  const fetchSiteContent = async () => {
    try {
      const data = await getContent();
      applyServerContent(data);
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
        },
        experience,
        skills,
        education,
        achievements
      };
      const res = await updateContent(payload);
      if (res?.content) {
        applyServerContent(res.content);
      } else {
        fetchSiteContent();
      }
      Alert.alert('Content Saved', 'Website content updated and published live.');
    } catch (err) {
      Alert.alert('Save Error', err.message || 'Could not update website content.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Content',
      'Reset all website content back to initial clinic defaults? Unsaved edits will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset to Defaults',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const res = await resetContent();
              if (res?.content) {
                applyServerContent(res.content);
              } else {
                fetchSiteContent();
              }
              Alert.alert('Reset Complete', 'Default website content restored.');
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

  // Generic indexed list helpers for stats, experience, skills, education, achievements
  const updateListField = (setter, idx, key, value) => {
    setter(prev => prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item)));
  };

  const removeListItem = (setter, idx) => {
    setter(prev => prev.filter((_, i) => i !== idx));
  };

  const updateStatField = (idx, key, value) => {
    setProfile(p => ({
      ...p,
      stats: (p.stats || []).map((st, i) => (i === idx ? { ...st, [key]: value } : st))
    }));
  };

  const addExperience = () => {
    setExperience(prev => [
      {
        id: Date.now(),
        date: 'March 2026 — Present',
        role: 'Consultant — Critical Care',
        org: 'Hospital Name',
        loc: 'Lucknow',
        badge: 'ICU Unit',
        points: ['Clinical management of critical care patients']
      },
      ...prev
    ]);
  };

  const addSkill = () => {
    setSkills(prev => [
      ...prev,
      {
        id: Date.now(),
        icon: '🩺',
        cat: 'Procedures',
        title: 'New Clinical Skill',
        desc: 'Description of clinical procedure or diagnosis.',
        prof: 90
      }
    ]);
  };

  const addEducation = () => {
    setEducation(prev => [
      {
        id: Date.now(),
        year: new Date().getFullYear().toString(),
        icon: '🎓',
        deg: 'Degree / Specialization Title',
        sf: 'Short Form',
        inst: 'Institution Name',
        uni: 'University / Board',
        badges: ['Key Specialty']
      },
      ...prev
    ]);
  };

  const addAchievement = () => {
    setAchievements(prev => [
      ...prev,
      {
        id: Date.now(),
        icon: '🏅',
        cat: 'Quality',
        year: new Date().getFullYear().toString(),
        title: 'Achievement Title',
        desc: 'Description of the milestone or recognition.',
        impact: 'Clinical Impact'
      }
    ]);
  };

  const cmsMenuItems = [
    { key: 'profile', label: 'Doctor Profile & Stats', icon: '👨‍⚕️' },
    { key: 'experience', label: `Experience (${experience.length})`, icon: '💼' },
    { key: 'skills', label: `Skills (${skills.length})`, icon: '🩺' },
    { key: 'education', label: `Education (${education.length})`, icon: '🎓' },
    { key: 'achievements', label: `Achievements (${achievements.length})`, icon: '🏅' }
  ];

  const getHeaderSubtitle = () => {
    if (activeSection === 'profile') return 'Doctor Profile, Clinic & Stats';
    if (activeSection === 'experience') return 'Career Roles & Experience';
    if (activeSection === 'skills') return 'Clinical Skills & Competencies';
    if (activeSection === 'education') return 'Qualifications & Degrees';
    if (activeSection === 'achievements') return 'Awards & Recognition';
    return 'Profile, Experience, Skills, Education & Awards';
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: theme.colors.surfaceHighlight,
      color: theme.colors.text,
      borderColor: theme.colors.border
    }
  ];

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
          <Animated.View
            style={{
              opacity: sectionFade,
              transform: [{ translateY: sectionSlide }]
            }}
          >
            {/* MAIN CMS MENU (All 5 Web CMS components; no forms auto-rendered on load) */}
            {activeSection === null && (
              <FadeInSlideCard index={0}>
                <Text style={[styles.sectionSelectorLabel, { color: theme.colors.textSecondary }]}>
                  CMS COMPONENTS
                </Text>
                <CompactMenuList
                  items={cmsMenuItems}
                  onSelect={openSection}
                  theme={theme}
                />
              </FadeInSlideCard>
            )}

            {/* 1. DOCTOR PROFILE, CLINIC & STATS */}
            {activeSection === 'profile' && (
              <View style={{ gap: 14 }}>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Doctor Profile & Stats"
                  theme={theme}
                />

                {/* Identity & Photo Card */}
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 18 }}>👨‍⚕️</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Identity & Credentials</Text>
                      <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
                        Profile picture, name, specialty & bio
                      </Text>
                    </View>
                  </View>

                  <View style={styles.photoContainer}>
                    <Image
                      source={resolveDoctorPhotoSource(profile.photo)}
                      style={styles.doctorPhotoThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1, gap: 8 }}>
                      <View style={styles.photoBtnRow}>
                        <TouchableOpacity
                          onPress={handlePickProfilePhoto}
                          disabled={pickingPhoto}
                          activeOpacity={0.8}
                          style={[
                            styles.uploadPhotoBtn,
                            { backgroundColor: theme.colors.primary, opacity: pickingPhoto ? 0.65 : 1 }
                          ]}
                        >
                          {pickingPhoto ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                          ) : (
                            <Text style={styles.uploadPhotoBtnText}>📷 Upload Picture</Text>
                          )}
                        </TouchableOpacity>

                        {profile.photo && profile.photo !== '/doctor.jpg' && (
                          <TouchableOpacity
                            onPress={() => setProfile((p) => ({ ...p, photo: '/doctor.jpg' }))}
                            activeOpacity={0.75}
                            style={[
                              styles.resetPhotoBtn,
                              { backgroundColor: theme.colors.surfaceHighlight, borderColor: theme.colors.border }
                            ]}
                          >
                            <Text style={[styles.resetPhotoBtnText, { color: theme.colors.textSecondary }]}>
                              Reset
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <View>
                        <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 0 }]}>
                          {profile.photo?.startsWith('data:image')
                            ? 'DEVICE PICTURE READY (TAP SAVE TO PUBLISH)'
                            : 'OR DIRECT PHOTO URL'}
                        </Text>
                        <TextInput
                          style={inputStyle}
                          value={profile.photo?.startsWith('data:image') ? '' : (profile.photo || '/doctor.jpg')}
                          onChangeText={t => setProfile(p => ({ ...p, photo: t }))}
                          placeholder={
                            profile.photo?.startsWith('data:image')
                              ? 'Uploaded from device (or paste URL)'
                              : '/doctor.jpg or https://...'
                          }
                          placeholderTextColor={theme.colors.textMuted}
                        />
                      </View>
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>FULL NAME</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.name}
                    onChangeText={t => setProfile(p => ({ ...p, name: t }))}
                    placeholder="e.g. Dr. Shiva Singh"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>REGISTRATION NO.</Text>
                      <TextInput
                        style={inputStyle}
                        value={profile.regNo}
                        onChangeText={t => setProfile(p => ({ ...p, regNo: t }))}
                        placeholder="e.g. 79855"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>DEGREES SUMMARY</Text>
                      <TextInput
                        style={inputStyle}
                        value={profile.degrees}
                        onChangeText={t => setProfile(p => ({ ...p, degrees: t }))}
                        placeholder="e.g. MBBS, B.Sc. CCM"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>PRIMARY SPECIALTY</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.specialty}
                    onChangeText={t => setProfile(p => ({ ...p, specialty: t }))}
                    placeholder="e.g. Critical Care Specialist"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>HEADER TAGLINE</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.tagline}
                    onChangeText={t => setProfile(p => ({ ...p, tagline: t }))}
                    placeholder="e.g. Critical Care & Internal Medicine · Lucknow"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>HERO INTRODUCTION BIO</Text>
                  <TextInput
                    style={[...inputStyle, styles.textArea]}
                    value={profile.heroBio}
                    onChangeText={t => setProfile(p => ({ ...p, heroBio: t }))}
                    multiline
                    numberOfLines={3}
                    placeholder="Brief tagline for the top of the webpage..."
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>ABOUT SECTION DETAILED BIO</Text>
                  <TextInput
                    style={[...inputStyle, styles.largeTextArea]}
                    value={profile.aboutBio}
                    onChangeText={t => setProfile(p => ({ ...p, aboutBio: t }))}
                    multiline
                    numberOfLines={5}
                    placeholder="Comprehensive clinical background and achievements..."
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>

                {/* Clinic & OPD Contact Card */}
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.cardIconPill, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 18 }}>🏥</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Clinic & OPD Contact</Text>
                      <Text style={[styles.sectionSubtitle, { color: theme.colors.textMuted }]}>
                        Phone, email, location, hours & Meet link
                      </Text>
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 0 }]}>PRIMARY PHONE</Text>
                      <TextInput
                        style={inputStyle}
                        value={profile.phone}
                        onChangeText={t => setProfile(p => ({ ...p, phone: t }))}
                        placeholder="+91-9889527343"
                        placeholderTextColor={theme.colors.textMuted}
                        keyboardType="phone-pad"
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 0 }]}>LOCATION</Text>
                      <TextInput
                        style={inputStyle}
                        value={profile.location}
                        onChangeText={t => setProfile(p => ({ ...p, location: t }))}
                        placeholder="Lucknow, UP"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                  </View>

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CLINIC EMAIL</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.email}
                    onChangeText={t => setProfile(p => ({ ...p, email: t }))}
                    placeholder="askdrshivasingh@gmail.com"
                    placeholderTextColor={theme.colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>OPD HOURS / TIMINGS</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.hours}
                    onChangeText={t => setProfile(p => ({ ...p, hours: t }))}
                    placeholder="Mon–Sat · 9:00 AM – 7:00 PM"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>GOOGLE MEET CONSULTATION ROOM LINK</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.googleMeetLink}
                    onChangeText={t => setProfile(p => ({ ...p, googleMeetLink: t }))}
                    placeholder="https://meet.google.com/shv-care-meet"
                    placeholderTextColor={theme.colors.textMuted}
                    autoCapitalize="none"
                  />

                  <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CLINIC ADDRESS</Text>
                  <TextInput
                    style={inputStyle}
                    value={profile.address}
                    onChangeText={t => setProfile(p => ({ ...p, address: t }))}
                    placeholder="Sahara City Homes, IIM Road, Lucknow"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                </View>

                {/* Hero Stats Bar Highlights Card */}
                <View style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <View style={styles.subHeaderBar}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Hero Stats Bar Highlights</Text>
                    <TouchableOpacity
                      onPress={() => setProfile(p => ({ ...p, stats: [...(p.stats || []), { num: '10+', label: 'New Metric' }] }))}
                      style={[styles.addSmallBtn, { backgroundColor: theme.colors.primary }]}
                    >
                      <Text style={styles.addSmallBtnText}>+ Add</Text>
                    </TouchableOpacity>
                  </View>

                  {(profile.stats || []).length === 0 ? (
                    <Text style={[styles.emptyHint, { color: theme.colors.textMuted }]}>
                      No stats configured yet. Tap + Add to add one.
                    </Text>
                  ) : (
                    (profile.stats || []).map((st, idx) => (
                      <View
                        key={idx}
                        style={[styles.innerItemBox, { backgroundColor: theme.colors.surfaceHighlight, borderColor: theme.colors.border }]}
                      >
                        <View style={styles.row}>
                          <View style={{ flex: 0.7 }}>
                            <Text style={[styles.miniLabel, { color: theme.colors.textMuted }]}>VALUE</Text>
                            <TextInput
                              style={inputStyle}
                              value={st.num || ''}
                              onChangeText={v => updateStatField(idx, 'num', v)}
                            />
                          </View>
                          <View style={{ flex: 1.5 }}>
                            <Text style={[styles.miniLabel, { color: theme.colors.textMuted }]}>LABEL</Text>
                            <TextInput
                              style={inputStyle}
                              value={st.label || ''}
                              onChangeText={v => updateStatField(idx, 'label', v)}
                            />
                          </View>
                          <TouchableOpacity
                            onPress={() =>
                              setProfile(p => ({ ...p, stats: (p.stats || []).filter((_, i) => i !== idx) }))
                            }
                            style={styles.inlineDelBtn}
                          >
                            <Text style={{ fontSize: 15 }}>🗑️</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* 2. EXPERIENCE TIMELINE */}
            {activeSection === 'experience' && (
              <View style={{ gap: 12 }}>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Experience"
                  theme={theme}
                />

                <View style={styles.subHeaderBar}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Career Roles ({experience.length})
                  </Text>
                  <AnimatedScaleButton
                    onPress={addExperience}
                    style={[styles.addSmallBtn, { backgroundColor: theme.colors.primary }]}
                  >
                    <Text style={styles.addSmallBtnText}>+ Add Role</Text>
                  </AnimatedScaleButton>
                </View>

                {experience.map((exp, idx) => (
                  <View
                    key={exp.id || idx}
                    style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.itemCardTop}>
                      <Text style={[styles.itemTag, { color: theme.colors.primary }]}>Role #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeListItem(setExperience, idx)}>
                        <Text style={styles.deleteLink}>🗑️ Remove</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>DESIGNATION / ROLE TITLE</Text>
                    <TextInput
                      style={inputStyle}
                      value={exp.role || ''}
                      onChangeText={v => updateListField(setExperience, idx, 'role', v)}
                    />

                    <View style={styles.row}>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>HOSPITAL / ORG</Text>
                        <TextInput
                          style={inputStyle}
                          value={exp.org || ''}
                          onChangeText={v => updateListField(setExperience, idx, 'org', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>LOCATION</Text>
                        <TextInput
                          style={inputStyle}
                          value={exp.loc || ''}
                          onChangeText={v => updateListField(setExperience, idx, 'loc', v)}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>TIME PERIOD</Text>
                        <TextInput
                          style={inputStyle}
                          value={exp.date || ''}
                          onChangeText={v => updateListField(setExperience, idx, 'date', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>UNIT BADGE</Text>
                        <TextInput
                          style={inputStyle}
                          value={exp.badge || ''}
                          onChangeText={v => updateListField(setExperience, idx, 'badge', v)}
                        />
                      </View>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>KEY RESPONSIBILITIES (ONE PER LINE)</Text>
                    <TextInput
                      style={[...inputStyle, styles.textArea]}
                      multiline
                      numberOfLines={3}
                      value={(exp.points || []).join('\n')}
                      onChangeText={v => updateListField(setExperience, idx, 'points', v.split('\n').filter(Boolean))}
                    />
                  </View>
                ))}
              </View>
            )}

            {/* 3. SKILLS & COMPETENCIES */}
            {activeSection === 'skills' && (
              <View style={{ gap: 12 }}>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Skills"
                  theme={theme}
                />

                <View style={styles.subHeaderBar}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Clinical Competencies ({skills.length})
                  </Text>
                  <AnimatedScaleButton
                    onPress={addSkill}
                    style={[styles.addSmallBtn, { backgroundColor: theme.colors.primary }]}
                  >
                    <Text style={styles.addSmallBtnText}>+ Add Skill</Text>
                  </AnimatedScaleButton>
                </View>

                {skills.map((sk, idx) => (
                  <View
                    key={sk.id || idx}
                    style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.itemCardTop}>
                      <Text style={[styles.itemTag, { color: theme.colors.primary }]}>Skill #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeListItem(setSkills, idx)}>
                        <Text style={styles.deleteLink}>🗑️ Remove</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.row}>
                      <View style={{ flex: 0.4 }}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>ICON</Text>
                        <TextInput
                          style={[...inputStyle, { textAlign: 'center', fontSize: 18 }]}
                          value={sk.icon || '🩺'}
                          onChangeText={v => updateListField(setSkills, idx, 'icon', v)}
                        />
                      </View>
                      <View style={{ flex: 1.6 }}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>SKILL TITLE</Text>
                        <TextInput
                          style={inputStyle}
                          value={sk.title || ''}
                          onChangeText={v => updateListField(setSkills, idx, 'title', v)}
                        />
                      </View>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CATEGORY</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 4 }}>
                      {SKILL_CATEGORIES.map(cat => {
                        const selected = (sk.cat || 'Procedures') === cat;
                        return (
                          <TouchableOpacity
                            key={cat}
                            onPress={() => updateListField(setSkills, idx, 'cat', cat)}
                            style={[
                              styles.chipBtn,
                              {
                                backgroundColor: selected ? theme.colors.primary : theme.colors.surfaceHighlight,
                                borderColor: selected ? theme.colors.primary : theme.colors.border
                              }
                            ]}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '700', color: selected ? '#fff' : theme.colors.textSecondary }}>
                              {cat}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>PROFICIENCY ({sk.prof || 90}%)</Text>
                    <View style={styles.profRow}>
                      <TouchableOpacity
                        style={[styles.stepBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceHighlight }]}
                        onPress={() => updateListField(setSkills, idx, 'prof', Math.max(50, (Number(sk.prof) || 90) - 5))}
                      >
                        <Text style={[styles.stepBtnText, { color: theme.colors.text }]}>−5%</Text>
                      </TouchableOpacity>
                      <View style={[styles.profBarTrack, { backgroundColor: theme.colors.surfaceHighlight }]}>
                        <View style={[styles.profBarFill, { width: `${Math.min(100, Math.max(10, Number(sk.prof) || 90))}%`, backgroundColor: theme.colors.primary }]} />
                      </View>
                      <TouchableOpacity
                        style={[styles.stepBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceHighlight }]}
                        onPress={() => updateListField(setSkills, idx, 'prof', Math.min(100, (Number(sk.prof) || 90) + 5))}
                      >
                        <Text style={[styles.stepBtnText, { color: theme.colors.text }]}>+5%</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>DESCRIPTION</Text>
                    <TextInput
                      style={[...inputStyle, styles.textArea]}
                      multiline
                      numberOfLines={2}
                      value={sk.desc || ''}
                      onChangeText={v => updateListField(setSkills, idx, 'desc', v)}
                    />
                  </View>
                ))}
              </View>
            )}

            {/* 4. EDUCATION & QUALIFICATIONS */}
            {activeSection === 'education' && (
              <View style={{ gap: 12 }}>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Education"
                  theme={theme}
                />

                <View style={styles.subHeaderBar}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Qualifications ({education.length})
                  </Text>
                  <AnimatedScaleButton
                    onPress={addEducation}
                    style={[styles.addSmallBtn, { backgroundColor: theme.colors.primary }]}
                  >
                    <Text style={styles.addSmallBtnText}>+ Add Degree</Text>
                  </AnimatedScaleButton>
                </View>

                {education.map((edu, idx) => (
                  <View
                    key={edu.id || idx}
                    style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.itemCardTop}>
                      <Text style={[styles.itemTag, { color: theme.colors.primary }]}>Qualification #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeListItem(setEducation, idx)}>
                        <Text style={styles.deleteLink}>🗑️ Remove</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>DEGREE NAME</Text>
                    <TextInput
                      style={inputStyle}
                      value={edu.deg || ''}
                      onChangeText={v => updateListField(setEducation, idx, 'deg', v)}
                    />

                    <View style={styles.row}>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>SHORT FORM</Text>
                        <TextInput
                          style={inputStyle}
                          value={edu.sf || ''}
                          onChangeText={v => updateListField(setEducation, idx, 'sf', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>PASSING YEAR</Text>
                        <TextInput
                          style={inputStyle}
                          value={edu.year || ''}
                          onChangeText={v => updateListField(setEducation, idx, 'year', v)}
                        />
                      </View>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>INSTITUTION</Text>
                    <TextInput
                      style={inputStyle}
                      value={edu.inst || ''}
                      onChangeText={v => updateListField(setEducation, idx, 'inst', v)}
                    />

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>UNIVERSITY / BOARD</Text>
                    <TextInput
                      style={inputStyle}
                      value={edu.uni || ''}
                      onChangeText={v => updateListField(setEducation, idx, 'uni', v)}
                    />

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>BADGES / HIGHLIGHTS (COMMA SEPARATED)</Text>
                    <TextInput
                      style={inputStyle}
                      value={(edu.badges || []).join(', ')}
                      onChangeText={v =>
                        updateListField(setEducation, idx, 'badges', v.split(',').map(s => s.trim()).filter(Boolean))
                      }
                    />
                  </View>
                ))}
              </View>
            )}

            {/* 5. ACHIEVEMENTS & RECOGNITION */}
            {activeSection === 'achievements' && (
              <View style={{ gap: 12 }}>
                <SubViewBackBar
                  onBack={goBackToMenu}
                  breadcrumb="CMS / Achievements"
                  theme={theme}
                />

                <View style={styles.subHeaderBar}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Achievements ({achievements.length})
                  </Text>
                  <AnimatedScaleButton
                    onPress={addAchievement}
                    style={[styles.addSmallBtn, { backgroundColor: theme.colors.primary }]}
                  >
                    <Text style={styles.addSmallBtnText}>+ Add Award</Text>
                  </AnimatedScaleButton>
                </View>

                {achievements.map((ach, idx) => (
                  <View
                    key={ach.id || idx}
                    style={[styles.sectionCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.itemCardTop}>
                      <Text style={[styles.itemTag, { color: theme.colors.primary }]}>Achievement #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeListItem(setAchievements, idx)}>
                        <Text style={styles.deleteLink}>🗑️ Remove</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.row}>
                      <View style={{ flex: 0.4 }}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>ICON</Text>
                        <TextInput
                          style={[...inputStyle, { textAlign: 'center', fontSize: 18 }]}
                          value={ach.icon || '🏅'}
                          onChangeText={v => updateListField(setAchievements, idx, 'icon', v)}
                        />
                      </View>
                      <View style={{ flex: 1.6 }}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary, marginTop: 4 }]}>TITLE</Text>
                        <TextInput
                          style={inputStyle}
                          value={ach.title || ''}
                          onChangeText={v => updateListField(setAchievements, idx, 'title', v)}
                        />
                      </View>
                    </View>

                    <View style={styles.row}>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CATEGORY</Text>
                        <TextInput
                          style={inputStyle}
                          value={ach.cat || ''}
                          onChangeText={v => updateListField(setAchievements, idx, 'cat', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>YEAR</Text>
                        <TextInput
                          style={inputStyle}
                          value={ach.year || ''}
                          onChangeText={v => updateListField(setAchievements, idx, 'year', v)}
                        />
                      </View>
                    </View>

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>IMPACT LABEL</Text>
                    <TextInput
                      style={inputStyle}
                      value={ach.impact || ''}
                      onChangeText={v => updateListField(setAchievements, idx, 'impact', v)}
                    />

                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>DESCRIPTION</Text>
                    <TextInput
                      style={[...inputStyle, styles.textArea]}
                      multiline
                      numberOfLines={3}
                      value={ach.desc || ''}
                      onChangeText={v => updateListField(setAchievements, idx, 'desc', v)}
                    />
                  </View>
                ))}
              </View>
            )}
          </Animated.View>

          {/* Save & Reset Bottom Action Buttons (only shown inside active section editor) */}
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
  photoBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  uploadPhotoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  uploadPhotoBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800'
  },
  resetPhotoBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  resetPhotoBtnText: {
    fontSize: 11.5,
    fontWeight: '700'
  },
  doctorPhotoThumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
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
  subHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  addSmallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10
  },
  addSmallBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800'
  },
  innerItemBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginTop: 10
  },
  miniLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    marginBottom: 4
  },
  inlineDelBtn: {
    justifyContent: 'flex-end',
    paddingBottom: 10,
    paddingHorizontal: 6
  },
  itemCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  itemTag: {
    fontSize: 12,
    fontWeight: '800'
  },
  deleteLink: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700'
  },
  chipBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1
  },
  profRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1
  },
  stepBtnText: {
    fontSize: 11.5,
    fontWeight: '700'
  },
  profBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden'
  },
  profBarFill: {
    height: '100%',
    borderRadius: 4
  },
  emptyHint: {
    fontSize: 12.5,
    marginTop: 6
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
    minHeight: 74,
    textAlignVertical: 'top'
  },
  largeTextArea: {
    minHeight: 120,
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
