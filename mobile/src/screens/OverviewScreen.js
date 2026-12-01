import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getAdminStats } from '../services/api';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import {
  AnimatedScaleButton,
  FadeInSlideCard,
  EcgMonitorBar,
  VitalPulseDot,
  ClinicalCrossIcon
} from '../components/MedicalUI';

export default function OverviewScreen({ onNavigateTab, onOpenNewAppointment }) {
  const { theme, isDark } = useTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const data = await getAdminStats();
      setStats(data);
    } catch (e) {
      console.warn('Overview stats error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const timer = setInterval(fetchStats, 30000);
    return () => clearInterval(timer);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const counts = stats?.counts || {
    totalAppointments: 0,
    pendingAppointments: 0,
    confirmedAppointments: 0,
    completedAppointments: 0,
    totalReviews: 5,
    avgRating: '4.8',
    totalMessages: 0,
    unreadMessages: 0,
    totalChatLogs: 0
  };

  const recentApts = stats?.recent?.appointments || [];
  const recentMsgs = stats?.recent?.messages || [];
  const recentReviews = stats?.recent?.reviews || [];

  const getInitials = (name) => {
    if (!name) return 'P';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title="Clinical Command"
        subtitle="Dr. Shiva Singh · Critical Care"
        engine={stats?.engine}
      />

      <ScrollView
        contentContainerStyle={styles.content}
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
        {/* Executive Doctor Telemetry Banner */}
        <FadeInSlideCard index={0}>
          <View style={[
            styles.heroCard,
            {
              backgroundColor: theme.colors.heroBg,
              borderColor: theme.colors.heroBorder
            }
          ]}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroTitleGroup}>
                <View style={styles.heroBadgeRow}>
                  <ClinicalCrossIcon size={18} color="#ffffff" bg="#0ea5e9" />
                  <Text style={styles.heroDeptTag}>CRITICAL CARE & INTERNAL MEDICINE</Text>
                </View>
                <Text style={styles.heroHeading}>Practice Overview</Text>
              </View>
              <View style={styles.heroLivePill}>
                <VitalPulseDot color="#34d399" size={6} />
                <Text style={styles.heroLiveText}>ACTIVE</Text>
              </View>
            </View>

            {/* Animated ECG Pulse Line */}
            <View style={styles.heroEcgBox}>
              <EcgMonitorBar
                label="OPD & ICU TELEMETRY"
                accentColor="#34d399"
                trackColor="rgba(255,255,255,0.14)"
                textColor="#bae6fd"
              />
            </View>

            {/* Quick Summary Telemetry Strip */}
            <View style={styles.heroFooterRow}>
              <View style={[styles.heroStatChip, { backgroundColor: theme.colors.heroSurface }]}>
                <Text style={styles.heroChipVal}>{counts.pendingAppointments || 0}</Text>
                <Text style={styles.heroChipLbl}>Pending Visits</Text>
              </View>
              <View style={[styles.heroStatChip, { backgroundColor: theme.colors.heroSurface }]}>
                <Text style={styles.heroChipVal}>{counts.unreadMessages || 0}</Text>
                <Text style={styles.heroChipLbl}>Unread Inbox</Text>
              </View>
              <View style={[styles.heroStatChip, { backgroundColor: theme.colors.heroSurface }]}>
                <Text style={styles.heroChipVal}>{counts.avgRating || '4.8'}★</Text>
                <Text style={styles.heroChipLbl}>Patient Rating</Text>
              </View>
            </View>
          </View>
        </FadeInSlideCard>

        {/* Quick Action Clinical Toolbar */}
        <FadeInSlideCard index={1}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            CLINICAL QUICK ACTIONS
          </Text>
          <View style={styles.quickBar}>
            <AnimatedScaleButton
              style={[styles.quickBtn, { backgroundColor: theme.colors.primary }]}
              onPress={onOpenNewAppointment}
            >
              <View style={styles.quickIconCircle}>
                <Text style={styles.quickBtnIcon}>📅</Text>
              </View>
              <Text style={styles.quickBtnText}>Book Visit</Text>
            </AnimatedScaleButton>

            <AnimatedScaleButton
              style={[styles.quickBtn, { backgroundColor: '#059669' }]}
              onPress={() =>
                Linking.openURL('https://wa.me/919889527343').catch(() =>
                  Alert.alert('WhatsApp Unavailable', 'Could not open WhatsApp on this device.')
                )
              }
            >
              <View style={styles.quickIconCircle}>
                <Text style={styles.quickBtnIcon}>💬</Text>
              </View>
              <Text style={styles.quickBtnText}>WhatsApp</Text>
            </AnimatedScaleButton>

            <AnimatedScaleButton
              style={[styles.quickBtn, { backgroundColor: '#0d9488' }]}
              onPress={() =>
                Linking.openURL('https://meet.google.com').catch(() =>
                  Alert.alert('Tele-OPD', 'Please open Google Meet directly or check app permissions.')
                )
              }
            >
              <View style={styles.quickIconCircle}>
                <Text style={styles.quickBtnIcon}>🩺</Text>
              </View>
              <Text style={styles.quickBtnText}>Tele-OPD</Text>
            </AnimatedScaleButton>
          </View>
        </FadeInSlideCard>

        {/* 2x2 KPI Telemetry Grid */}
        <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
          PRACTICE METRICS
        </Text>

        <View style={styles.kpiRow}>
          <StatCard
            index={1}
            compact
            title="Appointments"
            value={counts.totalAppointments}
            subtitle={`${counts.confirmedAppointments || 0} confirmed`}
            icon="🩺"
            color={theme.colors.primary}
            badge={counts.pendingAppointments > 0 ? `${counts.pendingAppointments} new` : null}
            onPress={() => onNavigateTab('appointments')}
          />

          <StatCard
            index={2}
            compact
            title="Reviews"
            value={counts.avgRating || '4.8'}
            suffix="★"
            subtitle={`${counts.totalReviews} verified`}
            icon="⭐"
            color="#f59e0b"
            onPress={() => onNavigateTab('reviews')}
          />
        </View>

        <View style={[styles.kpiRow, { marginBottom: 18 }]}>
          <StatCard
            index={3}
            compact
            title="Inquiries"
            value={counts.totalMessages}
            subtitle={counts.unreadMessages > 0 ? `${counts.unreadMessages} unread` : 'All read'}
            icon="✉️"
            color="#3b82f6"
            badge={counts.unreadMessages > 0 ? `${counts.unreadMessages} new` : null}
            onPress={() => onNavigateTab('messages')}
          />

          <StatCard
            index={4}
            compact
            title="24/7 AI Bot"
            value={counts.totalChatLogs}
            subtitle="Patient chats"
            icon="🤖"
            color="#10b981"
            onPress={() => onNavigateTab('chatlogs')}
          />
        </View>

        {/* Recent Appointments Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginBottom: 0 }]}>
            RECENT CONSULTATIONS
          </Text>
          <TouchableOpacity onPress={() => onNavigateTab('appointments')}>
            <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
              View All ({counts.totalAppointments}) →
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : recentApts.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>No recent consultations booked yet.</Text>
          </View>
        ) : (
          recentApts.map((apt, idx) => (
            <FadeInSlideCard key={apt.id || apt.apt_id || idx} index={idx + 3}>
              <AnimatedScaleButton
                scaleTo={0.98}
                style={[styles.itemCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}
                onPress={() => onNavigateTab('appointments')}
              >
                <View style={styles.itemTop}>
                  <View style={styles.patientRowLeft}>
                    <View style={[styles.initialsAvatar, { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primary }]}>
                      <Text style={[styles.initialsText, { color: theme.colors.primary }]}>
                        {getInitials(apt.name || apt.patientName)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
                        {apt.name || apt.patientName}
                      </Text>
                      <Text style={[styles.itemMeta, { color: theme.colors.textMuted }]} numberOfLines={1}>
                        {apt.phone} {apt.age ? `· ${apt.age} yrs` : ''} {apt.type ? `· ${apt.type}` : ''}
                      </Text>
                    </View>
                  </View>
                  <StatusBadge status={apt.status} />
                </View>

                <View style={[styles.itemBottom, { borderTopColor: theme.colors.surfaceHighlight }]}>
                  <Text style={[styles.itemTime, { color: theme.colors.primary }]}>
                    📅 {apt.date} · {apt.time_slot || apt.time || 'OPD'}
                  </Text>
                  {apt.phone ? (
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(`tel:${apt.phone}`).catch(() =>
                          Alert.alert('Dialer Error', 'Cannot launch phone dialer.')
                        )
                      }
                      style={[
                        styles.smallCallBtn,
                        { backgroundColor: isDark ? '#064e3b' : '#dcfce7' }
                      ]}
                    >
                      <Text style={{ color: isDark ? '#6ee7b7' : '#059669', fontSize: 11, fontWeight: '800' }}>
                        📞 Call
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </AnimatedScaleButton>
            </FadeInSlideCard>
          ))
        )}

        {/* Recent Messages Section */}
        <View style={[styles.sectionHeader, { marginTop: 14 }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginBottom: 0 }]}>
            LATEST INQUIRIES
          </Text>
          <TouchableOpacity onPress={() => onNavigateTab('messages')}>
            <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
              Inbox ({counts.totalMessages}) →
            </Text>
          </TouchableOpacity>
        </View>

        {recentMsgs.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>No incoming inquiries.</Text>
          </View>
        ) : (
          recentMsgs.map((msg, idx) => (
            <FadeInSlideCard key={msg.id || idx} index={idx + 4}>
              <AnimatedScaleButton
                scaleTo={0.98}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: theme.colors.card,
                    borderColor: msg.read ? theme.colors.cardBorder : theme.colors.primary,
                    borderLeftWidth: msg.read ? 1 : 4
                  }
                ]}
                onPress={() => onNavigateTab('messages')}
              >
                <View style={styles.itemTop}>
                  <View style={styles.patientRowLeft}>
                    <View style={[
                      styles.initialsAvatar,
                      {
                        backgroundColor: msg.read ? theme.colors.surfaceHighlight : theme.colors.primaryLight,
                        borderColor: msg.read ? theme.colors.border : theme.colors.primary
                      }
                    ]}>
                      <Text style={[styles.initialsText, { color: msg.read ? theme.colors.textSecondary : theme.colors.primary }]}>
                        {getInitials(msg.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
                        {msg.name}
                      </Text>
                      <Text numberOfLines={1} style={[styles.msgSubject, { color: theme.colors.textSecondary }]}>
                        {msg.subject || 'Consultation inquiry'}
                      </Text>
                    </View>
                  </View>
                  {!msg.read && <VitalPulseDot color={theme.colors.danger} size={7} />}
                </View>
                <Text numberOfLines={2} style={[styles.msgBody, { color: theme.colors.textMuted }]}>
                  {msg.message}
                </Text>
              </AnimatedScaleButton>
            </FadeInSlideCard>
          ))
        )}

        {/* Recent Reviews Section */}
        <View style={[styles.sectionHeader, { marginTop: 14 }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginBottom: 0 }]}>
            RECENT PATIENT REVIEWS
          </Text>
          <TouchableOpacity onPress={() => onNavigateTab('reviews')}>
            <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
              All Reviews ({counts.totalReviews}) →
            </Text>
          </TouchableOpacity>
        </View>

        {recentReviews.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>No reviews submitted yet.</Text>
          </View>
        ) : (
          recentReviews.map((rev, idx) => (
            <FadeInSlideCard key={rev.id || idx} index={idx + 5}>
              <AnimatedScaleButton
                scaleTo={0.98}
                style={[styles.itemCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}
                onPress={() => onNavigateTab('reviews')}
              >
                <View style={styles.itemTop}>
                  <View style={styles.patientRowLeft}>
                    <View style={[styles.initialsAvatar, { backgroundColor: theme.colors.surfaceHighlight, borderColor: '#f59e0b' }]}>
                      <Text style={[styles.initialsText, { color: '#d97706' }]}>
                        {getInitials(rev.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: theme.colors.text }]} numberOfLines={1}>
                        {rev.name}
                      </Text>
                      <Text style={[styles.itemMeta, { color: theme.colors.textMuted }]} numberOfLines={1}>
                        {rev.relation || rev.role || 'Patient'}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: '#f59e0b', fontSize: 12, fontWeight: '800' }}>
                    {'★'.repeat(Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5))))}
                  </Text>
                </View>
                <Text numberOfLines={2} style={[styles.msgBody, { color: theme.colors.textSecondary }]}>
                  "{rev.text || rev.comment || ''}"
                </Text>
              </AnimatedScaleButton>
            </FadeInSlideCard>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  heroCard: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 18,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  heroTitleGroup: { flex: 1 },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  heroDeptTag: {
    color: '#7dd3fc',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.9
  },
  heroHeading: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4
  },
  heroLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12
  },
  heroLiveText: {
    color: '#6ee7b7',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6
  },
  heroEcgBox: {
    marginBottom: 14,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.18)'
  },
  heroFooterRow: {
    flexDirection: 'row',
    gap: 8
  },
  heroStatChip: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center'
  },
  heroChipVal: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900'
  },
  heroChipLbl: {
    color: '#bae6fd',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1
  },
  quickBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  quickIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5
  },
  quickBtnIcon: { fontSize: 16 },
  quickBtnText: { color: '#ffffff', fontSize: 10.5, fontWeight: '800' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 10
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10
  },
  emptyBox: {
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 10
  },
  itemCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8
  },
  patientRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  initialsAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  initialsText: {
    fontSize: 13,
    fontWeight: '900'
  },
  itemName: {
    fontSize: 14.5,
    fontWeight: '800'
  },
  itemMeta: {
    fontSize: 11,
    marginTop: 1.5
  },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1
  },
  itemTime: {
    fontSize: 12,
    fontWeight: '700'
  },
  smallCallBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 9
  },
  msgSubject: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1
  },
  msgBody: {
    fontSize: 11.5,
    lineHeight: 16
  }
});
