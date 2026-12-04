import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Linking,
  ActivityIndicator,
  Alert,
  TouchableOpacity
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { usePortfolioContent } from '../context/ContentContext';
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
  const cms = usePortfolioContent();
  const doctorName = cms?.doctorName || 'Dr. Shiva Singh';
  const doctorSpecialty = cms?.doctorSpecialty || 'Critical Care Specialist';
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const fetchStats = async () => {
    try {
      const data = await getAdminStats();
      setStats(data);
      setFetchError('');
    } catch (e) {
      console.warn('Overview stats error:', e.message);
      setFetchError(e.message || 'Unable to connect to backend.');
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

  const recentActivity = useMemo(() => {
    const categoryUi = {
      visit: { tab: 'appointments', icon: '📅' },
      inbox: { tab: 'messages', icon: '✉️' },
      message: { tab: 'messages', icon: '✉️' },
      review: { tab: 'reviews', icon: '⭐' },
      bot: { tab: 'chatlogs', icon: '🤖' },
      cms: { tab: 'content', icon: '📝' },
      security: { tab: 'settings', icon: '🔐' },
      system: { tab: 'activity', icon: '⚙️' }
    };

    if (Array.isArray(stats?.recent?.activities)) {
      return stats.recent.activities.slice(0, 6).map((act, idx) => {
        const ui = categoryUi[act.category] || categoryUi.system;
        return {
          id: `act-${act.id || idx}`,
          kind: 'activity',
          tab: ui.tab,
          icon: ui.icon,
          title: act.title || 'System Activity',
          detail: act.detail || (act.actor ? `via ${act.actor.replace(/_/g, ' ')}` : 'Logged event'),
          timestamp: new Date(act.created_at || 0).getTime() || 0
        };
      });
    }

    const items = [];

    (stats?.recent?.appointments || []).forEach((apt, idx) => {
      const ts = new Date(apt.created_at || apt.date || 0).getTime() || 0;
      items.push({
        id: `apt-${apt.id || apt.apt_id || idx}`,
        kind: 'appointment',
        tab: 'appointments',
        icon: '📅',
        title: `Visit · ${apt.name || apt.patientName || 'Patient'}`,
        detail: `${apt.date || 'Scheduled'} · ${apt.time_slot || apt.time || 'OPD'}${apt.type ? ` · ${apt.type}` : ''}`,
        status: apt.status || 'pending',
        timestamp: ts
      });
    });

    (stats?.recent?.messages || []).forEach((msg, idx) => {
      const ts = new Date(msg.created_at || 0).getTime() || 0;
      items.push({
        id: `msg-${msg.id || idx}`,
        kind: 'message',
        tab: 'messages',
        icon: '✉️',
        title: `Inbox · ${msg.name || 'Sender'}`,
        detail: msg.subject || msg.message || 'Consultation inquiry',
        unread: !msg.read,
        timestamp: ts
      });
    });

    (stats?.recent?.reviews || []).forEach((rev, idx) => {
      const ts = new Date(rev.created_at || 0).getTime() || 0;
      items.push({
        id: `rev-${rev.id || idx}`,
        kind: 'review',
        tab: 'reviews',
        icon: '⭐',
        title: `Review · ${rev.name || 'Patient'}`,
        detail: rev.text || rev.comment || 'Verified feedback',
        rating: Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5))),
        timestamp: ts
      });
    });

    return items.sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
  }, [stats]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title={doctorName}
        subtitle={doctorSpecialty}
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
        {!!fetchError && !stats && (
          <TouchableOpacity
            onPress={() => {
              setLoading(true);
              fetchStats();
            }}
            activeOpacity={0.8}
            style={[
              styles.errorBanner,
              { backgroundColor: theme.colors.dangerLight, borderColor: `${theme.colors.danger}40` }
            ]}
          >
            <Text style={[styles.errorBannerTitle, { color: theme.colors.danger }]}>
              Backend not reachable · Tap to Retry
            </Text>
            <Text style={[styles.errorBannerSub, { color: theme.colors.textSecondary }]} numberOfLines={2}>
              {fetchError.split('\n')[0]}
            </Text>
          </TouchableOpacity>
        )}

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

        {/* Unified Recent Activity Section (Only bottom section shown after Practice Metrics) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginBottom: 0 }]}>
            RECENT ACTIVITY
          </Text>
          <TouchableOpacity
            onPress={() => onNavigateTab('activity')}
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
          >
            <Text style={[styles.viewAllLink, { color: theme.colors.primary }]}>
              View All →
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : recentActivity.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>No recent activity yet.</Text>
          </View>
        ) : (
          <FadeInSlideCard index={5}>
            <View style={[styles.activityCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }]}>
              {recentActivity.map((act, idx) => {
                const isLast = idx === recentActivity.length - 1;
                return (
                  <View key={act.id}>
                    <AnimatedScaleButton
                      scaleTo={0.98}
                      onPress={() => onNavigateTab(act.tab)}
                      style={styles.activityRow}
                    >
                      <View style={[styles.activityIconBox, { backgroundColor: theme.colors.surfaceHighlight }]}>
                        <Text style={styles.activityIcon}>{act.icon}</Text>
                      </View>

                      <View style={styles.activityBody}>
                        <Text style={[styles.activityTitle, { color: theme.colors.text }]} numberOfLines={1}>
                          {act.title}
                        </Text>
                        <Text style={[styles.activityDetail, { color: theme.colors.textMuted }]} numberOfLines={1}>
                          {act.detail}
                        </Text>
                      </View>

                      {act.kind === 'appointment' ? (
                        <StatusBadge status={act.status} />
                      ) : act.kind === 'message' ? (
                        act.unread ? (
                          <View style={[styles.unreadBadge, { backgroundColor: theme.colors.dangerLight }]}>
                            <VitalPulseDot color={theme.colors.danger} size={5.5} />
                            <Text style={[styles.unreadText, { color: theme.colors.danger }]}>New</Text>
                          </View>
                        ) : (
                          <Text style={[styles.activityChevron, { color: theme.colors.textMuted }]}>›</Text>
                        )
                      ) : act.kind === 'review' ? (
                        <Text style={styles.ratingTag}>{act.rating}★</Text>
                      ) : (
                        <Text style={[styles.activityChevron, { color: theme.colors.textMuted }]}>›</Text>
                      )}
                    </AnimatedScaleButton>
                    {!isLast && (
                      <View style={[styles.activityDivider, { backgroundColor: theme.colors.border }]} />
                    )}
                  </View>
                );
              })}
            </View>
          </FadeInSlideCard>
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
  activityCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 10,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 11
  },
  activityIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  activityIcon: {
    fontSize: 16
  },
  activityBody: {
    flex: 1
  },
  activityTitle: {
    fontSize: 13.5,
    fontWeight: '700'
  },
  activityDetail: {
    fontSize: 11.5,
    marginTop: 1.5
  },
  activityDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 61
  },
  unreadBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8
  },
  unreadText: {
    fontSize: 10.5,
    fontWeight: '800'
  },
  ratingTag: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: '800'
  },
  activityChevron: {
    fontSize: 18,
    fontWeight: '600'
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '700'
  },
  errorBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14
  },
  errorBannerTitle: {
    fontSize: 13,
    fontWeight: '800'
  },
  errorBannerSub: {
    fontSize: 11.5,
    marginTop: 2
  }
});
