import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  Linking
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import {
  getAppointments,
  createAppointment,
  updateAppointment
} from '../services/api';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { FadeInSlideCard, AnimatedScaleButton } from '../components/MedicalUI';
import {
  COUNTRY_PHONE_RULES,
  getCountryRule,
  sanitizeLocalDigits,
  validateBookingForm
} from '../utils/bookingValidation';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' }
];

const getAllowedNextStatuses = (currentStatus) => {
  const st = (currentStatus || 'pending').toLowerCase();
  if (st === 'pending') return ['confirmed', 'completed', 'cancelled'];
  if (st === 'confirmed') return ['completed', 'cancelled'];
  return [];
};

export default function AppointmentsScreen({ initialOpenModal = false }) {
  const { theme } = useTheme();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for New Appointment
  const [isModalVisible, setIsModalVisible] = useState(initialOpenModal);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    patientName: '',
    countryCode: '+91',
    phone: '',
    age: '',
    email: '',
    date: new Date().toISOString().split('T')[0],
    time: '10:00 AM',
    service: 'General Consultation',
    reason: '',
    status: 'pending'
  });

  const activePhoneRule = getCountryRule(formData.countryCode);

  // Modal State for Status Picker
  const [statusModalItem, setStatusModalItem] = useState(null);

  const fetchList = async () => {
    try {
      const data = await getAppointments();
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load appointments:', err.message);
      Alert.alert('Load Error', err.message || 'Could not load appointments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchList();
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(apt => {
      // Filter status
      if (activeFilter !== 'all' && (apt.status || 'pending').toLowerCase() !== activeFilter) {
        return false;
      }
      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const name = (apt.patientName || apt.name || '').toLowerCase();
      const phone = (apt.phone || '').toLowerCase();
      const service = (apt.service || '').toLowerCase();
      const reason = (apt.reason || apt.message || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || service.includes(q) || reason.includes(q);
    });
  }, [appointments, activeFilter, searchQuery]);

  const filterCounts = useMemo(() => {
    const counts = { all: appointments.length, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    appointments.forEach(a => {
      const st = (a.status || 'pending').toLowerCase();
      if (counts[st] !== undefined) counts[st]++;
    });
    return counts;
  }, [appointments]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateAppointment(id, { status: newStatus });
      setAppointments(prev =>
        prev.map(item => (item.id === id ? { ...item, status: newStatus } : item))
      );
      setStatusModalItem(null);
    } catch (err) {
      Alert.alert('Update Failed', err.message || 'Could not change status.');
    }
  };

  const handleCreateSubmit = async () => {
    const check = validateBookingForm({
      name: formData.patientName,
      countryCode: formData.countryCode,
      phone: formData.phone,
      age: formData.age,
      reason: formData.reason,
      email: formData.email,
      date: formData.date,
      time: formData.time
    });
    if (!check.valid) {
      Alert.alert('Invalid Booking Details', check.error);
      return;
    }

    setSaving(true);
    try {
      await createAppointment({
        name: check.cleanName,
        phone: check.formattedPhone,
        age: check.cleanAge,
        email: formData.email.trim(),
        date: formData.date.trim(),
        time_slot: formData.time.trim(),
        service: formData.service.trim() || 'General Consultation',
        reason: check.cleanReason,
        type: 'In-Person',
        source: 'mobile_admin'
      });
      Alert.alert('Success', 'New appointment booked successfully.');
      setIsModalVisible(false);
      setFormData({
        patientName: '',
        countryCode: '+91',
        phone: '',
        age: '',
        email: '',
        date: new Date().toISOString().split('T')[0],
        time: '10:00 AM',
        service: 'General Consultation',
        reason: '',
        status: 'pending'
      });
      fetchList();
    } catch (err) {
      Alert.alert('Creation Failed', err.message || 'Could not create appointment.');
    } finally {
      setSaving(false);
    }
  };

  const openWhatsApp = (rawPhone) => {
    if (!rawPhone) return;
    const cleanPhone = rawPhone.replace(/\D/g, '');
    const num = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    Linking.openURL(`https://wa.me/${num}`);
  };

  const openCall = (rawPhone) => {
    if (!rawPhone) return;
    const cleanPhone = rawPhone.replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title="Appointments"
        subtitle={`${appointments.length} Total Patients`}
      />

      {/* Top Controls: Search & New Appointment Button */}
      <View style={[styles.searchBarContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search by name, phone, or service..."
          placeholderTextColor={theme.colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={[styles.clearBtn, { color: theme.colors.textMuted }]}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs Horizontal Scroll */}
      <View style={styles.filterWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {STATUS_FILTERS.map(f => {
            const count = filterCounts[f.key] || 0;
            const active = activeFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[
                  styles.filterTab,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                    borderColor: active ? theme.colors.primary : theme.colors.border
                  }
                ]}
                onPress={() => setActiveFilter(f.key)}
              >
                <Text style={[styles.filterTabText, { color: active ? '#ffffff' : theme.colors.text }]}>
                  {f.label}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    { backgroundColor: active ? 'rgba(255,255,255,0.25)' : theme.colors.border }
                  ]}
                >
                  <Text style={[styles.countText, { color: active ? '#ffffff' : theme.colors.textSecondary }]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.loaderCenter}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loaderText, { color: theme.colors.textSecondary }]}>Loading patient schedule...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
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
          {filteredAppointments.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No Appointments Found</Text>
              <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
                {searchQuery ? 'No match for your search query.' : `No ${activeFilter !== 'all' ? activeFilter : ''} appointments scheduled.`}
              </Text>
              <TouchableOpacity
                style={[styles.emptyActionBtn, { backgroundColor: theme.colors.primary }]}
                onPress={() => setIsModalVisible(true)}
              >
                <Text style={styles.emptyActionBtnText}>+ Book New Patient</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredAppointments.map((item, idx) => {
              const name = item.patientName || item.name || 'Unnamed Patient';
              const phone = item.phone || '';
              const date = item.date || 'Unspecified Date';
              const time = item.time_slot || item.time || 'General OPD';
              const service = item.service || item.type || 'Clinical Visit';
              const reason = item.reason || item.message || '';
              const status = (item.status || 'pending').toLowerCase();
              const allowedNextStatuses = getAllowedNextStatuses(status);
              const meetUrl = item.meet_link || 'https://meet.google.com';
              const accentColor =
                status === 'confirmed'
                  ? '#10b981'
                  : status === 'completed'
                    ? '#3b82f6'
                    : status === 'cancelled'
                      ? '#ef4444'
                      : '#f59e0b';

              return (
                <FadeInSlideCard key={item.id} index={idx}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                      borderLeftWidth: 4,
                      borderLeftColor: accentColor
                    }
                  ]}
                >
                  {/* Top Row: Patient Name & Status */}
                  <View style={styles.cardHeader}>
                    <View style={styles.patientInfo}>
                      {item.apt_id ? (
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.colors.textMuted, marginBottom: 2 }}>
                          #{item.apt_id}
                        </Text>
                      ) : null}
                      <Text style={[styles.patientName, { color: theme.colors.text }]}>{name}</Text>
                      <Text style={[styles.patientService, { color: theme.colors.primary }]}>
                        🩺 {service}
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={allowedNextStatuses.length === 0}
                      onPress={() => allowedNextStatuses.length > 0 && setStatusModalItem(item)}
                    >
                      <StatusBadge status={status} />
                    </TouchableOpacity>
                  </View>

                  {/* Schedule Details Row */}
                  <View style={styles.detailsRow}>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>DATE</Text>
                      <Text style={[styles.detailValue, { color: theme.colors.text }]}>📅 {date}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>SLOT</Text>
                      <Text style={[styles.detailValue, { color: theme.colors.text }]}>⏰ {time}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>PHONE</Text>
                      <Text style={[styles.detailValue, { color: theme.colors.text }]}>📞 {phone || 'N/A'}</Text>
                    </View>
                  </View>

                  {/* Optional Reason / Notes */}
                  {reason.trim().length > 0 && (
                    <View style={[styles.reasonBox, { backgroundColor: theme.colors.surfaceHighlight }]}>
                      <Text style={[styles.reasonLabel, { color: theme.colors.textMuted }]}>Notes / Reason:</Text>
                      <Text style={[styles.reasonText, { color: theme.colors.textSecondary }]}>{reason}</Text>
                    </View>
                  )}

                  {/* Interactive Action Bar */}
                  <View style={[styles.actionBar, { borderTopColor: theme.colors.border }]}>
                    {phone ? (
                      <>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.callBtn]}
                          onPress={() => openCall(phone)}
                        >
                          <Text style={styles.actionBtnText}>📞 Call</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, styles.waBtn]}
                          onPress={() => openWhatsApp(phone)}
                        >
                          <Text style={styles.actionBtnText}>💬 WhatsApp</Text>
                        </TouchableOpacity>
                      </>
                    ) : null}

                    <TouchableOpacity
                      style={[styles.actionBtn, styles.meetBtn]}
                      onPress={() =>
                        Linking.openURL(meetUrl).catch(() =>
                          Alert.alert('Tele-OPD', 'Please open Google Meet directly or check app permissions.')
                        )
                      }
                    >
                      <Text style={styles.actionBtnText}>{item.meet_link ? '📹 Meet ↗' : '💻 Meet'}</Text>
                    </TouchableOpacity>

                    {allowedNextStatuses.length > 0 && (
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.statusBtn, { borderColor: theme.colors.border }]}
                        onPress={() => setStatusModalItem(item)}
                      >
                        <Text style={[styles.statusBtnText, { color: theme.colors.primary }]}>⚙️ Status</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                </FadeInSlideCard>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Floating Action Button for New Appointment */}
      <AnimatedScaleButton
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => setIsModalVisible(true)}
      >
        <Text style={styles.fabText}>+ Add Patient</Text>
      </AnimatedScaleButton>

      {/* Status Picker Modal */}
      {statusModalItem && (
        <Modal
          visible={!!statusModalItem}
          transparent
          animationType="fade"
          onRequestClose={() => setStatusModalItem(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Update Status</Text>
              <Text style={[styles.modalSubtitle, { color: theme.colors.textSecondary }]}>
                {statusModalItem.patientName || statusModalItem.name}
                {statusModalItem.apt_id ? ` · #${statusModalItem.apt_id}` : ''}
              </Text>

              {/* Meet Link quick editor (when Video Call or link present) */}
              <View style={{ marginBottom: 12 }}>
                <Text style={[styles.inputLabel, { color: theme.colors.textSecondary, marginTop: 0 }]}>
                  GOOGLE MEET LINK (OPTIONAL)
                </Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        marginBottom: 0,
                        backgroundColor: theme.colors.surfaceHighlight,
                        color: theme.colors.text,
                        borderColor: theme.colors.border
                      }
                    ]}
                    placeholder="https://meet.google.com/..."
                    placeholderTextColor={theme.colors.textMuted}
                    autoCapitalize="none"
                    value={statusModalItem.meet_link || ''}
                    onChangeText={t => setStatusModalItem(prev => ({ ...prev, meet_link: t }))}
                  />
                  <TouchableOpacity
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 11,
                      borderRadius: 10,
                      backgroundColor: '#10b981'
                    }}
                    onPress={async () => {
                      try {
                        await updateAppointment(statusModalItem.id, { meet_link: statusModalItem.meet_link || '' });
                        setAppointments(prev =>
                          prev.map(a => (a.id === statusModalItem.id ? { ...a, meet_link: statusModalItem.meet_link || '' } : a))
                        );
                        Alert.alert('Saved', 'Google Meet link updated.');
                      } catch (err) {
                        Alert.alert('Error', err.message || 'Could not update link.');
                      }
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {getAllowedNextStatuses(statusModalItem.status).map(st => (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.statusOption,
                    {
                      backgroundColor: theme.colors.surfaceHighlight,
                      borderColor: 'transparent'
                    }
                  ]}
                  onPress={() => handleStatusChange(statusModalItem.id, st)}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      { color: theme.colors.text }
                    ]}
                  >
                    {st === 'confirmed' && '✅ '}
                    {st === 'completed' && '🎉 '}
                    {st === 'cancelled' && '❌ '}
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: theme.colors.border }]}
                onPress={() => setStatusModalItem(null)}
              >
                <Text style={[styles.modalCloseText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* New Appointment Modal Form */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.formModalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Book New Appointment</Text>
            <Text style={[styles.modalSubtitle, { color: theme.colors.textSecondary }]}>
              Create consultation entry in Dr. Shiva's schedule
            </Text>

            <ScrollView style={styles.formScroll}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>PATIENT FULL NAME *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="e.g. Ramesh Kumar"
                placeholderTextColor={theme.colors.textMuted}
                value={formData.patientName}
                onChangeText={t => setFormData(prev => ({ ...prev, patientName: t }))}
              />

              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>PHONE NUMBER *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, marginBottom: 8 }}
              >
                {COUNTRY_PHONE_RULES.map(rule => {
                  const selected = formData.countryCode === rule.code;
                  return (
                    <TouchableOpacity
                      key={rule.code}
                      onPress={() =>
                        setFormData(prev => ({
                          ...prev,
                          countryCode: rule.code,
                          phone: sanitizeLocalDigits(prev.phone, rule.max)
                        }))
                      }
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 9,
                        borderWidth: 1,
                        backgroundColor: selected ? theme.colors.primary : theme.colors.surfaceHighlight,
                        borderColor: selected ? theme.colors.primary : theme.colors.border
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: selected ? '#fff' : theme.colors.text }}>
                        {rule.code} {rule.iso}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={[
                    styles.input,
                    {
                      width: 66,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: theme.colors.surfaceHighlight,
                      borderColor: theme.colors.border
                    }
                  ]}
                >
                  <Text style={{ fontWeight: '800', fontSize: 13.5, color: theme.colors.primary }}>
                    {formData.countryCode}
                  </Text>
                </View>
                <TextInput
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      backgroundColor: theme.colors.surfaceHighlight,
                      color: theme.colors.text,
                      borderColor: theme.colors.border
                    }
                  ]}
                  placeholder={activePhoneRule.example}
                  placeholderTextColor={theme.colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={activePhoneRule.max}
                  value={formData.phone}
                  onChangeText={t =>
                    setFormData(prev => ({
                      ...prev,
                      phone: sanitizeLocalDigits(t, activePhoneRule.max)
                    }))
                  }
                />
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 0.7 }}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>AGE *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    placeholder="e.g. 35"
                    placeholderTextColor={theme.colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={3}
                    value={formData.age}
                    onChangeText={t => setFormData(prev => ({ ...prev, age: sanitizeLocalDigits(t, 3) }))}
                  />
                </View>
                <View style={{ flex: 1.5 }}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>EMAIL ADDRESS</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    placeholder="e.g. patient@gmail.com"
                    placeholderTextColor={theme.colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={formData.email}
                    onChangeText={t => setFormData(prev => ({ ...prev, email: t }))}
                  />
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>DATE (YYYY-MM-DD)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    placeholder="2026-11-26"
                    placeholderTextColor={theme.colors.textMuted}
                    value={formData.date}
                    onChangeText={t => setFormData(prev => ({ ...prev, date: t }))}
                  />
                </View>
                <View style={styles.formCol}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>TIME SLOT</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                    placeholder="10:00 AM"
                    placeholderTextColor={theme.colors.textMuted}
                    value={formData.time}
                    onChangeText={t => setFormData(prev => ({ ...prev, time: t }))}
                  />
                </View>
              </View>

              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>CONSULTATION SERVICE</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="General Consultation / Cardiology / OPD"
                placeholderTextColor={theme.colors.textMuted}
                value={formData.service}
                onChangeText={t => setFormData(prev => ({ ...prev, service: t }))}
              />

              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>REASON FOR VISIT *</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: theme.colors.surfaceHighlight, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="Required: describe symptoms or reason for visit..."
                placeholderTextColor={theme.colors.textMuted}
                multiline
                numberOfLines={3}
                value={formData.reason}
                onChangeText={t => setFormData(prev => ({ ...prev, reason: t }))}
              />
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.colors.border }]}
                onPress={() => setIsModalVisible(false)}
                disabled={saving}
              >
                <Text style={[styles.modalCancelText, { color: theme.colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, { backgroundColor: theme.colors.primary }]}
                onPress={handleCreateSubmit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalSubmitText}>Save Visit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2
  },
  clearBtn: {
    fontSize: 14,
    paddingHorizontal: 6
  },
  filterWrapper: {
    marginBottom: 8
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600'
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10
  },
  countText: {
    fontSize: 11,
    fontWeight: '700'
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
  listContent: {
    padding: 16,
    paddingBottom: 90,
    gap: 12
  },
  card: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10
  },
  patientInfo: {
    flex: 1,
    paddingRight: 8
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700'
  },
  patientService: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(150,150,150,0.15)'
  },
  detailItem: {
    flex: 1
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600'
  },
  reasonBox: {
    padding: 8,
    borderRadius: 8,
    marginBottom: 10
  },
  reasonLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2
  },
  reasonText: {
    fontSize: 12,
    lineHeight: 16
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 6
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  callBtn: {
    backgroundColor: '#3b82f6'
  },
  waBtn: {
    backgroundColor: '#10b981'
  },
  meetBtn: {
    backgroundColor: '#0d9488'
  },
  statusBtn: {
    borderWidth: 1,
    backgroundColor: 'transparent',
    marginLeft: 'auto'
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600'
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '600'
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6
  },
  fabText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700'
  },
  emptyBox: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 20
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16
  },
  emptyActionBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10
  },
  emptyActionBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4
  },
  modalSubtitle: {
    fontSize: 13,
    marginBottom: 16
  },
  statusOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1.5
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600'
  },
  modalCloseBtn: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '600'
  },
  formModalCard: {
    width: '100%',
    maxHeight: '85%',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1
  },
  formScroll: {
    marginVertical: 10
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    marginTop: 8
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14
  },
  textArea: {
    minHeight: 65,
    textAlignVertical: 'top'
  },
  formRow: {
    flexDirection: 'row',
    gap: 10
  },
  formCol: {
    flex: 1
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600'
  },
  modalSubmitBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10
  },
  modalSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
  }
});