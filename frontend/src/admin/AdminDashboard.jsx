import { useState, useEffect } from 'react'
import { getAdminStats, adminLogin } from '../hooks/api'
import { useTheme } from '../context/ThemeContext'
import { usePortfolioContent } from '../context/ContentContext'
import OverviewTab from './tabs/OverviewTab'
import AppointmentsTab from './tabs/AppointmentsTab'
import ReviewsTab from './tabs/ReviewsTab'
import MessagesTab from './tabs/MessagesTab'
import ChatLogsTab from './tabs/ChatLogsTab'
import ContentTab from './tabs/ContentTab'
import SettingsTab from './tabs/SettingsTab'
import ActivityTab from './tabs/ActivityTab'
import toast from 'react-hot-toast'
import {
  FileText,
  Bot,
  CalendarCheck,
  Inbox,
  Star,
  Activity,
  Settings,
  LogOut,
  ExternalLink,
  Moon,
  Sun,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  ChevronRight,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react'

const TAB_LABELS = {
  overview: 'Overview',
  content: 'CMS',
  chatlogs: 'Bot Logs',
  appointments: 'Visits',
  messages: 'Inbox',
  reviews: 'Reviews',
  settings: 'Settings',
  activity: 'Activity'
}

export default function AdminDashboard({ onLogout, onBackToSite }) {
  const { dark, toggleTheme } = useTheme()
  const { content, refreshContent } = usePortfolioContent()
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [settingsResetKey, setSettingsResetKey] = useState(0)

  // Double-Authentication Logout Modal State (Step 1: Confirm, Step 2: Verify Admin Password)
  const [logoutStep, setLogoutStep] = useState(0)
  const [logoutPassword, setLogoutPassword] = useState('')
  const [logoutShowPwd, setLogoutShowPwd] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [logoutVerifying, setLogoutVerifying] = useState(false)

  const openLogoutAuth = () => {
    setSidebarOpen(false)
    setLogoutPassword('')
    setLogoutShowPwd(false)
    setLogoutError('')
    setLogoutVerifying(false)
    setLogoutStep(1)
  }

  const closeLogoutAuth = () => {
    if (logoutVerifying) return
    setLogoutStep(0)
    setLogoutPassword('')
    setLogoutShowPwd(false)
    setLogoutError('')
  }

  const handleConfirmLogoutVerify = async (e) => {
    e.preventDefault()
    const clean = logoutPassword.trim()
    if (!clean) {
      setLogoutError('Please enter your admin password to verify logout.')
      return
    }
    setLogoutVerifying(true)
    setLogoutError('')
    try {
      await adminLogin(clean)
      setLogoutStep(0)
      setLogoutPassword('')
      toast.success('Verified. Signed out securely.')
      onLogout()
    } catch (err) {
      const msg = err.response?.data?.error || 'Incorrect password. Logout denied.'
      setLogoutError(msg)
      toast.error(msg)
    } finally {
      setLogoutVerifying(false)
    }
  }

  const fetchStats = async () => {
    try {
      const { data } = await getAdminStats()
      if (data && typeof data === 'object') {
        setStats(data)
      }
    } catch (err) {
      console.warn('[AdminDashboard] Stats fetch issue:', err.message)
    }
  }

  useEffect(() => {
    fetchStats()
    const timer = setInterval(fetchStats, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false)
        setLogoutStep(0)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleTabChange = (t) => {
    if (t === 'settings') {
      setSettingsResetKey((k) => k + 1)
    }
    setTab(t)
    setSidebarOpen(false)
    fetchStats()
  }

  // Exact required menu order (1..6 in nav, 7. Logout pinned at bottom footer)
  const navItems = [
    { id: 'content',      label: 'CMS',      icon: FileText },
    { id: 'chatlogs',     label: 'Bot Logs', icon: Bot },
    { id: 'appointments', label: 'Visits',   icon: CalendarCheck, badge: stats?.counts?.pendingAppointments, badgeColor: 'bg-amber-500' },
    { id: 'messages',     label: 'Inbox',    icon: Inbox,         badge: stats?.counts?.unreadMessages,      badgeColor: 'bg-rose-500' },
    { id: 'reviews',      label: 'Reviews',          icon: Star },
    { id: 'activity',     label: 'Activity History', icon: Activity },
    { id: 'settings',     label: 'Settings',         icon: Settings }
  ]

  const doctorName = content?.profile?.name || 'Dr. Shiva Singh'
  const doctorRole = content?.profile?.specialty || 'Critical Care Specialist'
  const doctorPhoto = content?.profile?.photo || '/doctor.jpg'

  return (
    <div className="min-h-screen bg-sky-50/60 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-body flex transition-colors">
      {/* Mobile Sidebar Backdrop with Smooth Fade In/Out */}
      <div
        aria-hidden={!sidebarOpen}
        onClick={() => setSidebarOpen(false)}
        className={`fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-sm lg:hidden transition-opacity duration-300 ease-out ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Medical Sidebar (Desktop expandable/collapsible, Mobile slide-in drawer) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen z-50 flex flex-col justify-between bg-white dark:bg-gray-900 border-r border-sky-100 dark:border-white/10 transition-all duration-300 ease-out ${
          sidebarCollapsed ? 'lg:w-[76px] w-64 px-2.5 py-3.5' : 'w-64 p-3.5'
        } ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0 lg:shadow-none'
        }`}
      >
        <div className="flex flex-col min-h-0">
          {/* Brand Strip & Collapse / Close Controls */}
          <div
            className={`flex items-center pb-3 mb-3 border-b border-sky-100/80 dark:border-white/10 ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between px-1'
            }`}
          >
            {(!sidebarCollapsed || sidebarOpen) && (
              <div className={`flex items-center gap-2 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600 ring-4 ring-sky-100 dark:ring-sky-900/50" />
                <span className="text-[11px] font-bold uppercase tracking-widest text-sky-700 dark:text-sky-300">
                  Admin Menu
                </span>
              </div>
            )}

            {/* Desktop Collapse / Expand Toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-white/10 transition-colors"
            >
              {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>

            {/* Mobile Drawer Close Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg text-gray-500 hover:text-sky-700 hover:bg-sky-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Compact Doctor Profile (Clicking returns to Practice Overview) */}
          <button
            type="button"
            onClick={() => handleTabChange('overview')}
            title="Practice Overview"
            className={`group w-full flex items-center rounded-xl mb-4 text-left border transition-all duration-200 ${
              sidebarCollapsed ? 'lg:justify-center lg:p-1.5 p-2.5 gap-2.5' : 'p-2.5 gap-2.5'
            } ${
              tab === 'overview'
                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 shadow-sm'
                : 'bg-sky-50/40 dark:bg-white/[0.03] border-sky-100/80 dark:border-white/10 hover:bg-sky-50 dark:hover:bg-white/5 hover:border-sky-200'
            }`}
          >
            <div className="relative w-9 h-9 rounded-lg overflow-hidden border border-sky-300 dark:border-sky-700 flex-shrink-0 shadow-sm">
              <img
                src={doctorPhoto}
                alt={doctorName}
                className="w-full h-full object-cover object-top"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-900" />
            </div>

            <div className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate leading-tight">
                {doctorName}
              </div>
              <div className="text-[11px] text-sky-700 dark:text-sky-400 font-medium truncate">
                {doctorRole}
              </div>
            </div>
          </button>

          {/* Navigation Rows (Exact Order: CMS, Bot Logs, Visits, Inbox, Reviews, Settings) */}
          <nav aria-label="Doctor Admin Navigation" className="space-y-1 overflow-y-auto pr-0.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative w-full flex items-center rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                    sidebarCollapsed
                      ? 'lg:justify-center lg:px-0 lg:py-2.5 justify-between px-3 py-2.5'
                      : 'justify-between px-3 py-2.5'
                  } ${
                    active
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm shadow-sky-600/25'
                      : 'text-slate-600 dark:text-gray-300 hover:bg-sky-50 dark:hover:bg-white/5 hover:text-sky-700 dark:hover:text-white'
                  }`}
                >
                  <div className={`flex items-center ${sidebarCollapsed ? 'lg:gap-0 gap-2.5' : 'gap-2.5'} min-w-0`}>
                    <Icon
                      size={17}
                      strokeWidth={active ? 2.2 : 1.9}
                      className={`flex-shrink-0 transition-transform duration-200 ${
                        active ? 'text-white' : 'text-sky-600/80 dark:text-sky-400 group-hover:scale-105'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </div>

                  {item.badge > 0 ? (
                    <span
                      className={`rounded-full font-bold text-white transition-all ${
                        item.badgeColor || 'bg-amber-500'
                      } ${
                        sidebarCollapsed
                          ? 'lg:absolute lg:top-1.5 lg:right-2 lg:w-2 lg:h-2 lg:p-0 lg:text-[0px] px-1.5 py-0.5 text-[10px]'
                          : 'px-1.5 py-0.5 text-[10px]'
                      }`}
                    >
                      {sidebarCollapsed ? '' : item.badge}
                    </span>
                  ) : (
                    <ChevronRight
                      size={14}
                      className={`flex-shrink-0 transition-all duration-200 ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      } ${
                        active
                          ? 'text-white/90 translate-x-0.5'
                          : 'text-slate-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5'
                      }`}
                    />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* 7. Logout Pinned at Bottom with Subtle Red Accent */}
        <div className="pt-3 mt-3 border-t border-sky-100 dark:border-white/10">
          <button
            type="button"
            onClick={openLogoutAuth}
            title={sidebarCollapsed ? 'Logout' : undefined}
            className={`w-full flex items-center rounded-xl text-[13px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/20 hover:bg-rose-100/80 dark:hover:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/50 transition-all duration-200 ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0 lg:py-2.5 gap-2.5 px-3 py-2.5' : 'gap-2.5 px-3 py-2.5'
            }`}
          >
            <LogOut size={17} strokeWidth={2} className="flex-shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-gray-900/85 backdrop-blur-xl border-b border-sky-100 dark:border-white/10 px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl bg-sky-50 dark:bg-white/5 text-sky-700 dark:text-gray-200 hover:bg-sky-100 dark:hover:bg-white/10 border border-sky-200/70 dark:border-white/10 transition-colors"
            >
              <Menu size={18} />
            </button>
            <div className="text-xs text-gray-400 font-medium hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTabChange('overview')}
                className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
              >
                Portal
              </button>
              <span>/</span>
              <span className="text-gray-800 dark:text-gray-200 font-semibold">
                {TAB_LABELS[tab] || tab}
              </span>
              <span className={`ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                stats?.engine === 'firebase-firestore'
                  ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700/60'
                  : 'bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/60'
              }`}>
                {stats?.engine === 'firebase-firestore' ? '🔥 Cloud Firestore' : '📁 Local LowDB'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchStats}
              title="Refresh Data"
              className="p-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:scale-105 transition-transform"
            >
              <RefreshCw size={15} />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Dark Mode"
              className="p-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:scale-105 transition-transform"
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors"
            >
              <ExternalLink size={13} /> View Website
            </button>
          </div>
        </header>

        {/* Tab Body */}
        <main className="p-6 md:p-8 flex-1 overflow-y-auto max-w-7xl w-full mx-auto">
          {tab === 'overview' && (
            <OverviewTab stats={stats} onNavigateTab={handleTabChange} />
          )}
          {tab === 'appointments' && (
            <AppointmentsTab />
          )}
          {tab === 'reviews' && (
            <ReviewsTab />
          )}
          {tab === 'messages' && (
            <MessagesTab />
          )}
          {tab === 'chatlogs' && (
            <ChatLogsTab />
          )}
          {tab === 'content' && (
            <ContentTab onContentUpdated={() => { refreshContent(); fetchStats() }} />
          )}
          {tab === 'settings' && (
            <SettingsTab key={settingsResetKey} stats={stats} />
          )}
          {tab === 'activity' && (
            <ActivityTab />
          )}
        </main>
      </div>

      {/* Double-Authentication Logout Modal */}
      {logoutStep > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={closeLogoutAuth}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-gray-900 border border-sky-100 dark:border-white/10 rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                {logoutStep === 1 ? 'Step 1 of 2 · Confirmation' : 'Step 2 of 2 · Security Check'}
              </span>
              <button
                type="button"
                onClick={closeLogoutAuth}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                aria-label="Close logout modal"
              >
                <X size={16} />
              </button>
            </div>

            {logoutStep === 1 ? (
              <div>
                <h3 className="font-display font-bold text-xl text-gray-900 dark:text-white mb-1.5">
                  Confirm Logout
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-5">
                  Are you sure you want to sign out of the Doctor Admin Dashboard? Next step requires admin password verification.
                </p>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={closeLogoutAuth}
                    className="flex-1 py-2.5 rounded-xl border border-sky-200 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-sky-50 dark:hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoutStep(2)}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-500/20 transition-colors"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmLogoutVerify}>
                <h3 className="font-display font-bold text-xl text-gray-900 dark:text-white mb-1.5">
                  Verify Admin Password
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
                  Enter your admin security password to complete double authentication and sign out.
                </p>

                <div className="relative mb-2">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={logoutShowPwd ? 'text' : 'password'}
                    autoFocus
                    value={logoutPassword}
                    onChange={(e) => {
                      setLogoutPassword(e.target.value)
                      if (logoutError) setLogoutError('')
                    }}
                    placeholder="Enter admin password…"
                    className={`w-full bg-sky-50/60 dark:bg-white/5 border rounded-xl pl-10 pr-10 py-2.5 text-xs text-gray-800 dark:text-gray-100 outline-none transition-colors ${
                      logoutError
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-sky-200 dark:border-white/10 focus:border-sky-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setLogoutShowPwd((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    title={logoutShowPwd ? 'Hide password' : 'Show password'}
                  >
                    {logoutShowPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>

                {logoutError && (
                  <p className="text-[11px] font-medium text-rose-500 mb-3">{logoutError}</p>
                )}

                <div className="flex gap-2.5 mt-4">
                  <button
                    type="button"
                    disabled={logoutVerifying}
                    onClick={() => {
                      setLogoutError('')
                      setLogoutStep(1)
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-sky-200 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-sky-50 dark:hover:bg-white/5 transition-colors disabled:opacity-60"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={logoutVerifying}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-500/20 transition-colors disabled:opacity-60"
                  >
                    {logoutVerifying ? 'Verifying…' : 'Verify & Logout'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
