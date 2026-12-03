import { useState, useEffect, useMemo, useCallback } from 'react'
import toast from 'react-hot-toast'
import {
  Activity,
  Clock,
  Trash2,
  Search,
  RefreshCw,
  CalendarCheck,
  Inbox,
  Star,
  Bot,
  FileText,
  Shield,
  Settings,
  X,
  Check
} from 'lucide-react'
import {
  getActivities,
  updateActivityRetention,
  clearActivityHistory
} from '../../hooks/api'

const RETENTION_OPTIONS = [
  { key: '1d', badge: '1D', label: '1 Day', hint: 'Auto-delete after 24 hours' },
  { key: '7d', badge: '1W', label: '1 Week', hint: 'Auto-delete after 7 days' },
  { key: '30d', badge: '1M', label: '1 Month', hint: 'Maximum storage limit (30 days)' }
]

const CATEGORY_META = {
  all: { label: 'All', Icon: Activity, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-900/30' },
  visit: { label: 'Visits', Icon: CalendarCheck, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-900/30' },
  inbox: { label: 'Inbox', Icon: Inbox, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/30' },
  review: { label: 'Reviews', Icon: Star, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/30' },
  bot: { label: 'Bot', Icon: Bot, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/30' },
  cms: { label: 'CMS', Icon: FileText, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-900/30' },
  security: { label: 'Security', Icon: Shield, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/30' },
  system: { label: 'System', Icon: Settings, color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800' }
}

function formatDateTime(isoString) {
  if (!isoString) return 'Just now'
  const date = new Date(isoString)
  if (isNaN(date.getTime())) return 'Recent'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function ActivityTab() {
  const [activities, setActivities] = useState([])
  const [retention, setRetention] = useState('30d')
  const [loading, setLoading] = useState(true)
  const [savingRetention, setSavingRetention] = useState(false)
  const [retentionMenuOpen, setRetentionMenuOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const loadActivities = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await getActivities()
      setActivities(Array.isArray(data?.activities) ? data.activities : [])
      if (data?.retention) setRetention(data.retention)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load activity history')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadActivities()
  }, [loadActivities])

  const handleChangeRetention = async (nextKey) => {
    setRetentionMenuOpen(false)
    if (savingRetention || nextKey === retention) return
    setSavingRetention(true)
    try {
      const { data } = await updateActivityRetention(nextKey)
      setRetention(data?.retention || nextKey)
      setActivities(Array.isArray(data?.activities) ? data.activities : [])
      toast.success(data?.message || 'Auto-delete policy updated')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update retention setting')
    } finally {
      setSavingRetention(false)
    }
  }

  const handleConfirmClear = async () => {
    setClearing(true)
    try {
      await clearActivityHistory()
      setActivities([])
      setConfirmClearOpen(false)
      toast.success('Activity history cleared')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to clear activity history')
    } finally {
      setClearing(false)
    }
  }

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return activities.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (!q) return true
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.detail || '').toLowerCase().includes(q) ||
        (item.actor || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      )
    })
  }, [activities, categoryFilter, searchQuery])

  const activeRetention = RETENTION_OPTIONS.find((r) => r.key === retention) || RETENTION_OPTIONS[2]

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-4">
        {/* Compact Header + Side-Corner Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-gray-900 dark:text-white">
              Activity History
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Clinical visits, inbox, reviews, bot chats, CMS updates & logins (max 1 month)
            </p>
          </div>

          {/* Side-Corner Auto-Delete & Refresh Icon Buttons */}
          <div className="flex items-center gap-2 self-end sm:self-auto relative">
            <button
              type="button"
              onClick={loadActivities}
              disabled={loading}
              title="Refresh activities"
              className="p-2 rounded-xl border border-sky-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:bg-sky-50 dark:hover:bg-white/5 transition-colors"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              type="button"
              disabled={savingRetention}
              onClick={() => setRetentionMenuOpen((v) => !v)}
              title="Auto-delete retention policy"
              className="px-3 py-2 rounded-xl border border-sky-200 dark:border-white/10 bg-sky-50/70 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 hover:bg-sky-100/70 dark:hover:bg-sky-900/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Clock size={14} />
              <span>{activeRetention.badge}</span>
            </button>

            {retentionMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setRetentionMenuOpen(false)}
                />
                <div className="absolute right-0 top-11 z-40 w-64 bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/15 rounded-2xl shadow-xl p-2 space-y-1">
                  <div className="px-2.5 py-1.5 border-b border-sky-100 dark:border-white/10">
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      Auto-Delete History
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Max storage allowed: 1 month
                    </p>
                  </div>
                  {RETENTION_OPTIONS.map((opt) => {
                    const selected = retention === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleChangeRetention(opt.key)}
                        className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between transition-colors ${
                          selected
                            ? 'bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400'
                            : 'hover:bg-slate-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[10.5px] text-gray-400">{opt.hint}</div>
                        </div>
                        {selected && <Check size={14} />}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Search & Category Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, patient, CMS update, or login..."
              className="w-full pl-9 pr-9 py-2 rounded-xl border border-sky-100 dark:border-white/10 bg-slate-50/70 dark:bg-gray-800/70 text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {Object.entries(CATEGORY_META).map(([key, meta]) => {
              const active = categoryFilter === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-sky-50 dark:hover:bg-white/10'
                  }`}
                >
                  {meta.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Activity Feed */}
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading activity history...</div>
        ) : filteredActivities.length === 0 ? (
          <div className="py-14 text-center border border-dashed border-sky-200 dark:border-white/10 rounded-xl">
            <Activity size={28} className="mx-auto text-gray-300 dark:text-gray-600 mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              No Activity Recorded
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {activities.length === 0
                ? 'Activity history is empty or has been cleared.'
                : 'No entries match your selected filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sky-50 dark:divide-white/5 border border-sky-100 dark:border-white/10 rounded-xl overflow-hidden">
            {filteredActivities.map((item, idx) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.system
              const Icon = meta.Icon
              return (
                <div
                  key={`${item.id || 'act'}-${idx}`}
                  className="p-4 flex items-start justify-between gap-4 hover:bg-sky-50/40 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`w-9 h-9 rounded-xl ${meta.bg} ${meta.color} flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {item.title || 'Activity Event'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${meta.bg} ${meta.color}`}>
                          {meta.label}
                        </span>
                        {item.actor && (
                          <span className="text-[10px] font-medium text-gray-400 capitalize">
                            · {item.actor.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      {item.detail && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 break-words">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-[11px] font-medium text-gray-400 whitespace-nowrap shrink-0">
                    {formatDateTime(item.created_at)}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {/* Clear History Footer (Lower Side) */}
        {!loading && activities.length > 0 && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={clearing}
              className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 disabled:opacity-45 flex items-center gap-1.5 transition-colors"
            >
              <Trash2 size={13} />
              Clear Activity History
            </button>
          </div>
        )}
      </div>

      {/* Clear Confirmation Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => !clearing && setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">
              Clear Activity History?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
              This will permanently delete all stored activity logs. Future actions will continue to be tracked under your auto-delete window ({activeRetention.label}).
            </p>
            <div className="flex justify-end gap-2.5 mt-6">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={handleConfirmClear}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {clearing ? 'Clearing...' : 'Yes, Clear All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
