import { useState } from 'react'
import api, { adminChangePassword } from '../../hooks/api'
import { usePortfolioContent } from '../../context/ContentContext'
import {
  Lock,
  Database,
  Info,
  Check,
  Download,
  ArrowLeft,
  ChevronRight,
  Activity,
  AlertCircle
} from 'lucide-react'
import toast from 'react-hot-toast'

const SETTINGS_MENU_ITEMS = [
  { key: 'password', label: 'Password', icon: Lock },
  { key: 'backend',  label: 'Backend & Database', icon: Database },
  { key: 'about',    label: 'About App', icon: Info }
]

export default function SettingsTab({ stats }) {
  const { content } = usePortfolioContent()
  const doctorName = (content?.profile?.name || '').trim() || 'Dr. Shiva Singh'
  const [activeView, setActiveView] = useState(null)

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirm] = useState('')
  const [changing, setChanging] = useState(false)

  const [pinging, setPinging] = useState(false)
  const [healthResult, setHealthResult] = useState(null)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!oldPassword || !newPassword) return toast.error('Please enter old and new passwords')
    if (newPassword !== confirmPassword) return toast.error('New passwords do not match')
    if (newPassword.length < 4) return toast.error('Password must be at least 4 characters')

    try {
      setChanging(true)
      await adminChangePassword({ oldPassword, newPassword })
      toast.success('Admin password updated successfully! 🔒')
      setOldPassword('')
      setNewPassword('')
      setConfirm('')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password')
    } finally {
      setChanging(false)
    }
  }

  const handleExportData = () => {
    window.open('/api/content', '_blank')
  }

  const handleTestHealth = async () => {
    const started = Date.now()
    setPinging(true)
    try {
      const { data } = await api.get('/health')
      setHealthResult({
        ok: true,
        latency: Date.now() - started,
        database: data?.database || (stats?.engine === 'firebase-firestore' ? 'Firebase Firestore (Cloud)' : 'Local LowDB (File)'),
        message: data?.message || 'API running'
      })
      toast.success('Backend connection healthy')
    } catch (err) {
      setHealthResult({
        ok: false,
        message: err.response?.data?.error || err.message || 'Health check failed'
      })
      toast.error('Backend health check failed')
    } finally {
      setPinging(false)
    }
  }

  const isFirestore = stats?.engine === 'firebase-firestore'
  const totalRecords =
    (stats?.counts?.totalAppointments || 0) +
    (stats?.counts?.totalReviews || 0) +
    (stats?.counts?.totalMessages || 0)

  const renderBackBar = (viewLabel) => (
    <div className="flex items-center justify-between gap-3 mb-4">
      <button
        type="button"
        onClick={() => setActiveView(null)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-gray-900 border border-sky-200/80 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-gray-200 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-white/5 transition-colors shadow-sm"
      >
        <ArrowLeft size={14} className="text-sky-600 dark:text-sky-400" />
        <span>Back</span>
      </button>
      <span className="text-xs font-medium text-gray-400">
        Settings / <span className="text-gray-700 dark:text-gray-200 font-semibold">{viewLabel}</span>
      </span>
    </div>
  )

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="font-display font-bold text-2xl text-gray-900 dark:text-white">Admin & System Settings</h1>
        <p className="text-gray-400 text-xs mt-0.5">
          {activeView === null
            ? 'Select a category to configure password security, server status, or app details'
            : 'Manage system preferences and diagnostics'}
        </p>
      </div>

      {/* Main Compact Settings Menu (Only 3 options; no form shown on load) */}
      {activeView === null && (
        <div className="bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm divide-y divide-sky-100/80 dark:divide-white/10">
          {SETTINGS_MENU_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveView(item.key)}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-sky-50/80 dark:hover:bg-white/5 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Icon size={17} className="text-sky-600 dark:text-sky-400 flex-shrink-0" />
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 group-hover:text-sky-700 dark:group-hover:text-white">
                    {item.label}
                  </span>
                </div>
                <ChevronRight
                  size={16}
                  className="text-gray-300 dark:text-gray-600 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all"
                />
              </button>
            )
          })}
        </div>
      )}

      {/* View 1: Password Settings */}
      {activeView === 'password' && (
        <div>
          {renderBackBar('Password')}
          <div className="bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Lock size={18} />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">Change Security Password</h2>
                <p className="text-gray-400 text-[11px]">Update the master credentials used to access this dashboard</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3 max-w-md text-xs">
              <div>
                <label className="block text-gray-400 mb-1 font-medium">Current Password</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter current password…"
                  className="w-full bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-gray-800 dark:text-gray-200 outline-none focus:border-sky-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1 font-medium">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password…"
                    className="w-full bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-gray-800 dark:text-gray-200 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1 font-medium">Confirm New</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Confirm new…"
                    className="w-full bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-gray-800 dark:text-gray-200 outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={changing}
                className="mt-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition-all shadow-md shadow-sky-500/20 disabled:opacity-60"
              >
                {changing ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View 2: Backend & Database */}
      {activeView === 'backend' && (
        <div>
          {renderBackBar('Backend & Database')}
          <div className="bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Database size={18} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">Backend & Database</h2>
                  <p className="text-gray-400 text-[11px]">System runtime, API endpoint, and data adapter status</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleTestHealth}
                disabled={pinging}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors disabled:opacity-60"
              >
                <Activity size={14} />
                <span>{pinging ? 'Checking…' : 'Ping Health'}</span>
              </button>
            </div>

            {healthResult && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                  healthResult.ok
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  {healthResult.ok ? <Check size={14} /> : <AlertCircle size={14} />}
                  {healthResult.ok ? `${healthResult.message} · ${healthResult.database}` : healthResult.message}
                </span>
                {healthResult.ok && (
                  <span className="font-mono text-[11px]">{healthResult.latency} ms</span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex justify-between items-center">
                <span className="text-gray-400">API Endpoint</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check size={14} /> {api.defaults.baseURL || '/api'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex justify-between items-center">
                <span className="text-gray-400">Database Adapter</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {isFirestore ? 'Firebase Cloud Firestore' : 'lowdb (portfolio.json)'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex justify-between items-center">
                <span className="text-gray-400">Database Records</span>
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {totalRecords} items
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-50/50 dark:bg-white/5 border border-sky-100 dark:border-white/10 flex justify-between items-center">
                <span className="text-gray-400">Backend Status</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">Connected</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sky-200 dark:border-white/10 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-white/10 text-xs font-semibold transition-colors"
              >
                <Download size={14} /> Export Content JSON
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View 3: About App */}
      {activeView === 'about' && (
        <div>
          {renderBackBar('About App')}
          <div className="bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Info size={18} />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">About Application</h2>
                <p className="text-gray-400 text-[11px]">Clinical Care Admin Portal specifications</p>
              </div>
            </div>

            <div className="divide-y divide-sky-100/80 dark:divide-white/10 rounded-xl border border-sky-100 dark:border-white/10 bg-sky-50/40 dark:bg-white/[0.03] text-xs">
              <div className="px-4 py-3 flex justify-between items-center">
                <span className="text-gray-400">Application</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">{doctorName} · Doctor Admin Dashboard</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center">
                <span className="text-gray-400">Version</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">v1.0.0</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center">
                <span className="text-gray-400">Frontend Stack</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">React 18 · Tailwind CSS · Vite</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center">
                <span className="text-gray-400">Cloud Engine</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {isFirestore ? 'Firebase Cloud Firestore' : 'Local LowDB'}
                </span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center">
                <span className="text-gray-400">Specialty</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">Critical Care & Internal Medicine</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
