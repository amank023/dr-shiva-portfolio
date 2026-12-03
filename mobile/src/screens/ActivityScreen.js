import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Pressable
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import {
  getActivities,
  updateActivityRetention,
  clearActivityHistory
} from '../services/api';
import Header from '../components/Header';
import { AnimatedScaleButton } from '../components/MedicalUI';

const RETENTION_OPTIONS = [
  { key: '1d', badge: '1D', label: '1 Day', desc: 'Auto-delete logs older than 24 hours' },
  { key: '7d', badge: '1W', label: '1 Week', desc: 'Auto-delete logs older than 7 days' },
  { key: '30d', badge: '1M', label: '1 Month', desc: 'Maximum storage allowed (30 days)' }
];

const CATEGORY_META = {
  all: { label: 'All', icon: '📋', color: '#0284c7' },
  visit: { label: 'Visits', icon: '📅', color: '#0ea5e9' },
  inbox: { label: 'Inbox', icon: '✉️', color: '#6366f1' },
  review: { label: 'Reviews', icon: '⭐', color: '#f59e0b' },
  bot: { label: 'Bot', icon: '🤖', color: '#10b981' },
  cms: { label: 'CMS', icon: '📝', color: '#8b5cf6' },
  security: { label: 'Security', icon: '🔐', color: '#ef4444' },
  system: { label: 'System', icon: '⚙️', color: '#64748b' }
};

function formatTimeAgo(isoString) {
  if (!isoString) return 'Just now';
  const ts = new Date(isoString).getTime();
  if (isNaN(ts)) return 'Recent';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function ActivityScreen({ onNavigateTab }) {
  const { theme } = useTheme();
  const [activities, setActivities] = useState([]);
  const [retention, setRetention] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingRetention, setSavingRetention] = useState(false);
  const [retentionMenuOpen, setRetentionMenuOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchActivities = useCallback(async () => {
    try {
      const res = await getActivities();
      setActivities(Array.isArray(res?.activities) ? res.activities : []);
      if (res?.retention) setRetention(res.retention);
    } catch (err) {
      Alert.alert('Load Error', err.message || 'Unable to load activity history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchActivities();
  };

  const handleSelectRetention = async (nextKey) => {
    setRetentionMenuOpen(false);
    if (savingRetention || nextKey === retention) return;
    setSavingRetention(true);
    try {
      const res = await updateActivityRetention(nextKey);
      setRetention(res?.retention || nextKey);
      setActivities(Array.isArray(res?.activities) ? res.activities : []);
    } catch (err) {
      Alert.alert('Update Failed', err.message || 'Could not update retention policy.');
    } finally {
      setSavingRetention(false);
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Activity History',
      'Permanently delete all stored activity logs? New actions will continue to be recorded under your auto-delete setting.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            try {
              await clearActivityHistory();
              setActivities([]);
            } catch (err) {
              Alert.alert('Clear Failed', err.message || 'Could not clear activity history.');
            } finally {
              setClearing(false);
            }
          }
        }
      ]
    );
  };

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.detail || '').toLowerCase().includes(q) ||
        (item.actor || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      );
    });
  }, [activities, categoryFilter, searchQuery]);

  const activeRetentionMeta = RETENTION_OPTIONS.find((r) => r.key === retention) || RETENTION_OPTIONS[2];

  const handleItemPress = (item) => {
    if (!onNavigateTab) return;
    if (item.category === 'visit') onNavigateTab('appointments');
    else if (item.category === 'inbox' || item.category === 'message') onNavigateTab('messages');
    else if (item.category === 'review') onNavigateTab('reviews');
    else if (item.category === 'bot') onNavigateTab('chatlogs');
    else if (item.category === 'cms') onNavigateTab('content');
    else if (item.category === 'security') onNavigateTab('settings');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title="Activity History"
        subtitle="Clinical & admin trail"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Compact Top Toolbar: Search + Side-Corner Auto-Delete Button */}
        <View style={styles.topControlsRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search activity..."
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.searchInput, { color: theme.colors.text }]}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={[styles.clearSearch, { color: theme.colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setRetentionMenuOpen(true)}
            accessibilityLabel="Auto-delete retention settings"
            style={[
              styles.retentionCornerBtn,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }
            ]}
          >
            {savingRetention ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <>
                <Text style={styles.cornerClockIcon}>⏱️</Text>
                <Text style={[styles.cornerBadgeText, { color: theme.colors.primary }]}>
                  {activeRetentionMeta.badge}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Category Filter Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {Object.entries(CATEGORY_META).map(([key, meta]) => {
            const active = categoryFilter === key;
            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.75}
                onPress={() => setCategoryFilter(key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.card,
                    borderColor: active ? theme.colors.primary : theme.colors.cardBorder
                  }
                ]}
              >
                <Text style={styles.filterEmoji}>{meta.icon}</Text>
                <Text
                  style={[
                    styles.filterLabel,
                    { color: active ? '#ffffff' : theme.colors.textSecondary }
                  ]}
                >
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Activity Feed */}
        {loading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 28 }} />
        ) : filteredActivities.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }
            ]}
          >
            <Text style={styles.emptyIcon}>🗂️</Text>
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              No Activity Found
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.colors.textMuted }]}>
              {activities.length === 0
                ? 'Activity history is currently empty.'
                : 'No entries match your active category or search filter.'}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.feedCard,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }
            ]}
          >
            {filteredActivities.map((item, idx) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.system;
              const isLast = idx === filteredActivities.length - 1;
              return (
                <View key={`${item.id || 'act'}-${idx}`}>
                  <AnimatedScaleButton
                    scaleTo={0.985}
                    onPress={() => handleItemPress(item)}
                    style={styles.feedRow}
                  >
                    <View
                      style={[
                        styles.feedIconBox,
                        { backgroundColor: `${meta.color}18` }
                      ]}
                    >
                      <Text style={styles.feedIcon}>{meta.icon}</Text>
                    </View>

                    <View style={styles.feedBody}>
                      <View style={styles.feedTopLine}>
                        <Text
                          style={[styles.feedTitle, { color: theme.colors.text }]}
                          numberOfLines={1}
                        >
                          {item.title || 'System Event'}
                        </Text>
                        <Text style={[styles.feedTime, { color: theme.colors.textMuted }]}>
                          {formatTimeAgo(item.created_at)}
                        </Text>
                      </View>

                      {!!item.detail && (
                        <Text
                          style={[styles.feedDetail, { color: theme.colors.textSecondary }]}
                          numberOfLines={2}
                        >
                          {item.detail}
                        </Text>
                      )}

                      <View style={styles.feedMetaRow}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: `${meta.color}18` }
                          ]}
                        >
                          <Text style={[styles.catBadgeText, { color: meta.color }]}>
                            {meta.label}
                          </Text>
                        </View>
                        {!!item.actor && (
                          <Text style={[styles.actorText, { color: theme.colors.textMuted }]}>
                            via {item.actor.replace(/_/g, ' ')}
                          </Text>
                        )}
                      </View>
                    </View>
                  </AnimatedScaleButton>

                  {!isLast && (
                    <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Clear History Footer (Lower Side) */}
        {!loading && activities.length > 0 && (
          <View style={styles.bottomFooter}>
            <TouchableOpacity
              onPress={handleClearHistory}
              disabled={clearing}
              activeOpacity={0.75}
              style={[
                styles.bottomClearBtn,
                {
                  backgroundColor: theme.colors.dangerLight,
                  borderColor: `${theme.colors.danger}33`,
                  opacity: clearing ? 0.55 : 1
                }
              ]}
            >
              <Text style={[styles.bottomClearText, { color: theme.colors.danger }]}>
                {clearing ? 'Clearing History...' : '🗑️ Clear Activity History'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Compact Auto-Delete Retention Picker Modal */}
      <Modal
        visible={retentionMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRetentionMenuOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setRetentionMenuOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.cardBorder }
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                  Auto-Delete History
                </Text>
                <Text style={[styles.modalSubtitle, { color: theme.colors.textMuted }]}>
                  Store up to 1 month maximum
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setRetentionMenuOpen(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.modalClose, { color: theme.colors.textMuted }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalOptions}>
              {RETENTION_OPTIONS.map((opt) => {
                const selected = retention === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    activeOpacity={0.78}
                    onPress={() => handleSelectRetention(opt.key)}
                    style={[
                      styles.modalOptionRow,
                      {
                        backgroundColor: selected
                          ? `${theme.colors.primary}15`
                          : theme.colors.surfaceHighlight,
                        borderColor: selected ? theme.colors.primary : theme.colors.cardBorder
                      }
                    ]}
                  >
                    <View style={styles.modalOptionTextCol}>
                      <Text
                        style={[
                          styles.modalOptionLabel,
                          { color: selected ? theme.colors.primary : theme.colors.text }
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text style={[styles.modalOptionDesc, { color: theme.colors.textMuted }]}>
                        {opt.desc}
                      </Text>
                    </View>
                    {selected && (
                      <Text style={[styles.modalCheck, { color: theme.colors.primary }]}>✓</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  topControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0
  },
  clearSearch: { fontSize: 15, paddingHorizontal: 6, fontWeight: '700' },
  retentionCornerBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5
  },
  cornerClockIcon: { fontSize: 14 },
  cornerBadgeText: { fontSize: 12.5, fontWeight: '800' },
  filterRow: {
    gap: 8,
    paddingBottom: 12
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1
  },
  filterEmoji: { fontSize: 12 },
  filterLabel: { fontSize: 12, fontWeight: '700' },
  feedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden'
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 13,
    gap: 11
  },
  feedIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1
  },
  feedIcon: { fontSize: 17 },
  feedBody: { flex: 1 },
  feedTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  feedTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700'
  },
  feedTime: {
    fontSize: 11,
    fontWeight: '600'
  },
  feedDetail: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17
  },
  feedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6
  },
  catBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4
  },
  actorText: {
    fontSize: 10.5,
    fontWeight: '600',
    textTransform: 'capitalize'
  },
  divider: {
    height: 1,
    marginLeft: 62
  },
  emptyBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center'
  },
  emptyIcon: { fontSize: 28, marginBottom: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  emptyDesc: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  bottomFooter: {
    marginTop: 18,
    paddingTop: 4
  },
  bottomClearBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bottomClearText: {
    fontSize: 13,
    fontWeight: '700'
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800'
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '700',
    padding: 4
  },
  modalOptions: {
    gap: 9
  },
  modalOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11
  },
  modalOptionTextCol: { flex: 1, paddingRight: 10 },
  modalOptionLabel: { fontSize: 14, fontWeight: '700' },
  modalOptionDesc: { fontSize: 11.5, marginTop: 2 },
  modalCheck: { fontSize: 16, fontWeight: '800' }
});
