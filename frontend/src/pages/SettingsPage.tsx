import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader } from '../components/ui/PageState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { Switch } from '../components/ui/Switch'
import { Select } from '../components/ui/Select'
import { cn } from '../utils/cn'
import { useSession, resetSession } from '../utils/identity'
import {
  UserRound,
  LogOut,
  Palette,
  Shield,
  Bell,
  Database,
  HelpCircle,
  Moon,
  Sun,
  Monitor,
  Droplets,
  Type,
  Minimize2,
  Move,
  Eye,
  Mail,
  Users,
  Key,
  Lock,
  AlertTriangle,
  Download,
  FileText,
  MessageSquare,
  Globe,
  Accessibility,
  Wifi,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  Settings,
  Info,
  UserPlus,
  UserCheck,
  Clock,
  Keyboard,
} from 'lucide-react'

// ============ Types ============

interface UserPreferences {
  theme: 'LIGHT' | 'DARK' | 'SYSTEM'
  accentColor: 'BLUE' | 'PURPLE' | 'GREEN' | 'CYAN'
  fontSize: 'SMALL' | 'MEDIUM' | 'LARGE'
  compactMode: boolean
  reduceAnimations: boolean
  sidebarPreference: 'EXPANDED' | 'COLLAPSED'
  profileVisibility: 'PUBLIC' | 'CONNECTIONS' | 'PRIVATE'
  showEmail: boolean
  showContactInfo: boolean
  connectionRequestsFrom: 'EVERYONE' | 'CONNECTIONS_ONLY' | 'NO_ONE'
  teamInvitesFrom: 'EVERYONE' | 'CONNECTIONS_ONLY' | 'NO_ONE'
  notifyConnectionRequests: boolean
  notifyAcceptedConnections: boolean
  notifyTeamInvitations: boolean
  notifyTeamApplicationUpdates: boolean
  notifyHackathonAnnouncements: boolean
  notifyEventReminders: boolean
  notifyPlatformAnnouncements: boolean
  notifyEmail: boolean
  notifyInApp: boolean
  largerText: boolean
  highContrast: boolean
  reduceMotion: boolean
  keyboardNavigation: boolean
  screenReaderOptimized: boolean
}

interface AccountInfo {
  id: number
  email: string
  username: string
  role: string
  profileId: number | null
  createdAt: string
  enabled: boolean
}

interface SettingsTab {
  id: string
  label: string
  icon: React.ReactNode
  description: string
}

const TABS: SettingsTab[] = [
  { id: 'appearance', label: 'Appearance', icon: <Palette className="h-5 w-5" />, description: 'Theme, colors, fonts, and layout preferences' },
  { id: 'account', label: 'Account', icon: <UserRound className="h-5 w-5" />, description: 'Email, password, username, and account status' },
  { id: 'privacy', label: 'Privacy & Security', icon: <Shield className="h-5 w-5" />, description: 'Profile visibility, contact info, and connection controls' },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="h-5 w-5" />, description: 'Manage what notifications you receive and how' },
  { id: 'accessibility', label: 'Accessibility', icon: <Accessibility className="h-5 w-5" />, description: 'Text size, contrast, motion, and screen reader options' },
  { id: 'sessions', label: 'Active Sessions', icon: <Wifi className="h-5 w-5" />, description: 'View and manage your active login sessions' },
  { id: 'data', label: 'Data & Support', icon: <Database className="h-5 w-5" />, description: 'Download data, policies, support, and logout' },
]

// ============ Helpers ============

function applyThemeToDocument(theme: 'LIGHT' | 'DARK' | 'SYSTEM', accentColor: string) {
  const root = document.documentElement
  if (theme === 'SYSTEM') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.classList.toggle('dark', prefersDark)
    root.classList.toggle('light', !prefersDark)
  } else {
    root.classList.toggle('dark', theme === 'DARK')
    root.classList.toggle('light', theme === 'LIGHT')
  }
  // Apply accent color
  root.setAttribute('data-accent', accentColor.toLowerCase())
}

function getAccentColorClass(accent: string): string {
  const colors: Record<string, string> = {
    BLUE: 'er',
    PURPLE: 'violet',
    GREEN: 'emerald',
    CYAN: 'cyan',
  }
  return colors[accent] || 'er'
}

// ============ SettingsSection Component ============

function SettingsSection({ title, description, children, icon }: {
  title: string
  description: string
  children: React.ReactNode
  icon: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
      <div className="flex items-start gap-4 mb-6">
        <div className="h-10 w-10 rounded-xl bg-er-500/15 flex items-center justify-center flex-shrink-0 text-er-300">
          {icon}
        </div>
        <div>
          <h3 className="font-display font-semibold text-[16px] text-ink-50">{title}</h3>
          <p className="text-caption text-ink-400 mt-0.5">{description}</p>
        </div>
      </div>
      <div>{children}</div>
    </section>
  )
}

function SettingRow({ label, description, children, icon }: {
  label: string
  description?: string
  children: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 border-t border-white/5 first:border-t-0">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {icon && <span className="h-5 w-5 text-ink-400 flex-shrink-0 mt-0.5" aria-hidden="true">{icon}</span>}
        <div className="min-w-0">
          <p className="font-medium text-body-sm text-ink-50 truncate">{label}</p>
          {description && <p className="text-caption text-ink-400 mt-0.5">{description}</p>}
        </div>
      </div>
      <div className="flex-shrink-0 ml-4">{children}</div>
    </div>
  )
}

// ============ Main Settings Page ============

export default function SettingsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const session = useSession()
  const [activeTab, setActiveTab] = useState('appearance')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const name = session?.name ?? null
  const role = session?.role ?? null
  const accountId = session?.userId ?? null

  // Fetch preferences
  const { data: preferences, isLoading: prefsLoading } = useQuery({
    queryKey: ['settings', 'preferences'],
    queryFn: () => api.get<UserPreferences>('/settings/preferences'),
    staleTime: 30_000,
  })

  // Fetch account info
  const { data: account, isLoading: accountLoading } = useQuery({
    queryKey: ['settings', 'account'],
    queryFn: () => api.get<AccountInfo>('/settings/account'),
    staleTime: 30_000,
  })

  // Apply theme on preference change
  useEffect(() => {
    if (preferences) {
      applyThemeToDocument(preferences.theme, getAccentColorClass(preferences.accentColor))
      // Apply font size
      document.documentElement.classList.remove('text-sm', 'text-base', 'text-lg')
      document.documentElement.classList.add(
        preferences.fontSize === 'SMALL' ? 'text-sm' :
        preferences.fontSize === 'LARGE' ? 'text-lg' : 'text-base'
      )
      // Apply compact mode
      document.documentElement.classList.toggle('compact-mode', preferences.compactMode)
      // Apply reduce animations
      document.documentElement.classList.toggle('reduce-animations', preferences.reduceAnimations)
      // Apply accessibility
      document.documentElement.classList.toggle('larger-text', preferences.largerText)
      document.documentElement.classList.toggle('high-contrast', preferences.highContrast)
      document.documentElement.classList.toggle('reduce-motion', preferences.reduceMotion)
    }
  }, [preferences])

  // Initialize theme on mount
  useEffect(() => {
    if (preferences) {
      applyThemeToDocument(preferences.theme, getAccentColorClass(preferences.accentColor))
    }
  }, [])

  // Mutation for updating preferences
  const updatePrefsMutation = useMutation({
    mutationFn: (update: Partial<UserPreferences>) => api.put<UserPreferences>('/settings/preferences', update),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'preferences'] })
      setSaveMessage({ type: 'success', text: 'Preferences saved successfully' })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (err: Error) => {
      setSaveMessage({ type: 'error', text: err.message || 'Failed to save preferences' })
      setTimeout(() => setSaveMessage(null), 5000)
    },
  })

  // Mutation for account updates
  const updateAccountMutation = useMutation({
    mutationFn: ({ endpoint, body }: { endpoint: string; body: object }) => api.put(endpoint, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'account'] })
      queryClient.invalidateQueries({ queryKey: ['settings', 'preferences'] })
      setSaveMessage({ type: 'success', text: 'Account updated successfully' })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (err: Error) => {
      setSaveMessage({ type: 'error', text: err.message || 'Failed to update account' })
      setTimeout(() => setSaveMessage(null), 5000)
    },
  })

  // Logout handler
  const handleSignOut = () => {
    resetSession('logout')
    navigate('/login', { replace: true })
  }

  // Logout all sessions
  const logoutAllSessions = useMutation({
    mutationFn: () => api.post('/settings/sessions/logout-all', {}),
    onSuccess: () => {
      handleSignOut()
    },
  })

  // Debounced preference update
  const updatePreference = useCallback((key: string, value: unknown) => {
    updatePrefsMutation.mutate({ [key]: value } as Partial<UserPreferences>)
  }, [updatePrefsMutation])

  const handleAccountUpdate = (endpoint: string, body: object) => {
    updateAccountMutation.mutate({ endpoint, body })
  }

  if (prefsLoading || accountLoading) {
    return (
      <PageContainer width="full">
        <PageHeader title="Settings" sub="Loading your preferences..." />
        <div className="space-y-4">
          <div className="h-8 bg-er-800 rounded-xl animate-pulse" />
          <div className="h-8 bg-er-800 rounded-xl animate-pulse" />
          <div className="h-8 bg-er-800 rounded-xl animate-pulse" />
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer width="full">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation */}
        <aside className={cn(
          'lg:w-64 flex-shrink-0',
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 lg:static' : 'hidden lg:block'
        )}>
          <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden">
            <div className="p-4 border-b border-white/10">
              <h2 className="font-display font-semibold text-[15px] text-ink-50">Settings</h2>
            </div>
            <nav className="p-2" aria-label="Settings categories">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setMobileMenuOpen(false) }}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-body-sm font-medium transition-all',
                    activeTab === tab.id
                      ? 'bg-er-500/15 text-er-300'
                      : 'text-ink-400 hover:text-ink-100 hover:bg-white/5'
                  )}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                >
                  <span className="flex-shrink-0" aria-hidden="true">{tab.icon}</span>
                  <span className="truncate">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Account Info Card */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-er-500 to-er-600 text-white font-display font-bold text-[18px] flex-shrink-0" aria-hidden="true">
                {name ? name.charAt(0).toUpperCase() : <UserRound className="h-5 w-5 text-er-200" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display font-semibold text-[15px] text-ink-50 truncate">{name ?? 'Unknown'}</p>
                <p className="text-caption text-ink-400 truncate">{account?.email ?? 'Loading...'}</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-white/10 flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate('/profile')}>
                Edit Profile
              </Button>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-3.5 w-3.5 mr-1" />
              </Button>
            </div>
          </div>
        </aside>

        {/* Mobile Menu Button */}
        <button
          className="lg:hidden fixed bottom-4 right-4 z-40 rounded-xl bg-er-500 p-3 shadow-lg"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open settings menu"
        >
          <Settings className="h-5 w-5 text-white" />
        </button>

        {/* Mobile Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {saveMessage && (
            <div className={cn(
              'mb-6 rounded-xl border p-4 flex items-center gap-3 animate-slide-down',
              saveMessage.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            )} role="alert">
              {saveMessage.type === 'success' ? <Check className="h-5 w-5 flex-shrink-0" /> : <AlertTriangle className="h-5 w-5 flex-shrink-0" />}
              <p className="text-body-sm font-medium">{saveMessage.text}</p>
            </div>
          )}

          <PageHeader title="Settings" sub={TABS.find(t => t.id === activeTab)?.description} />

          {/* Appearance Tab */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <SettingsSection
                title="Theme"
                description="Choose how Campus Connect looks on your device"
                icon={<Palette className="h-5 w-5" />}
              >
                <SettingRow
                  label="Color Theme"
                  description="System default follows your OS setting"
                  icon={<Monitor className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.theme || 'SYSTEM'}
                    onChange={(e) => updatePreference('theme', e.target.value)}
                    options={[
                      { value: 'LIGHT', label: 'Light' },
                      { value: 'DARK', label: 'Dark' },
                      { value: 'SYSTEM', label: 'System Default' },
                    ]}
                  />
                </SettingRow>

                <SettingRow
                  label="Accent Color"
                  description="Primary color used for buttons, links, and highlights"
                  icon={<Droplets className="h-5 w-5" />}
                >
                  <div className="flex items-center gap-3">
                    {(['BLUE', 'PURPLE', 'GREEN', 'CYAN'] as const).map(color => (
                      <button
                        key={color}
                        onClick={() => updatePreference('accentColor', color)}
                        className={cn(
                          'h-10 w-10 rounded-xl border-2 transition-all',
                          preferences?.accentColor === color
                            ? 'border-white scale-105 shadow-lg'
                            : 'border-white/10 hover:border-white/30'
                        )}
                        style={{ backgroundColor: `hsl(${{
                          BLUE: '220 100% 50%',
                          PURPLE: '270 100% 50%',
                          GREEN: '160 100% 40%',
                          CYAN: '190 100% 40%',
                        }[color]})` }}
                        aria-label={`Accent color: ${color}`}
                        aria-pressed={preferences?.accentColor === color}
                      />
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  label="Font Size"
                  description="Adjust text size across the application"
                  icon={<Type className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.fontSize || 'MEDIUM'}
                    onChange={(e) => updatePreference('fontSize', e.target.value)}
                    options={[
                      { value: 'SMALL', label: 'Small' },
                      { value: 'MEDIUM', label: 'Medium' },
                      { value: 'LARGE', label: 'Large' },
                    ]}
                  />
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Layout"
                description="Customize spacing and sidebar behavior"
                icon={<Minimize2 className="h-5 w-5" />}
              >
                <SettingRow
                  label="Compact Mode"
                  description="Reduce spacing throughout the application"
                  icon={<Move className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.compactMode || false}
                    onChange={(e) => updatePreference('compactMode', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Reduce Animations"
                  description="Disable non-essential transitions and animations"
                  icon={<Moon className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.reduceAnimations || false}
                    onChange={(e) => updatePreference('reduceAnimations', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Sidebar Preference"
                  description="Default sidebar state when opening the app"
                  icon={<ChevronLeft className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.sidebarPreference || 'EXPANDED'}
                    onChange={(e) => updatePreference('sidebarPreference', e.target.value)}
                    options={[
                      { value: 'EXPANDED', label: 'Expanded' },
                      { value: 'COLLAPSED', label: 'Collapsed' },
                    ]}
                  />
                </SettingRow>
              </SettingsSection>
            </div>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              <SettingsSection
                title="Account Information"
                description="Your account details and creation date"
                icon={<UserRound className="h-5 w-5" />}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Account ID</label>
                    <p className="text-body text-ink-50 font-mono">#{account?.id ?? accountId}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Role</label>
                    <Badge variant="outline" className="text-body-sm">
                      {role === 'student' ? 'Student' : 'Admin'}
                    </Badge>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Email Address</label>
                    <p className="text-body text-ink-50">{account?.email}</p>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Username</label>
                    <p className="text-body text-ink-50">{account?.username ?? name}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Account Created</label>
                    <p className="text-body text-ink-50">
                      {account?.createdAt ? new Date(account.createdAt).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Status</label>
                    <Badge variant={account?.enabled ? 'success' : 'danger'}>
                      {account?.enabled ? 'Active' : 'Deactivated'}
                    </Badge>
                  </div>
                </div>
              </SettingsSection>

              <SettingsSection
                title="Update Email"
                description="Change your account email address"
                icon={<Mail className="h-5 w-5" />}
              >
                <EmailChangeForm onSubmit={handleAccountUpdate} />
              </SettingsSection>

              <SettingsSection
                title="Change Password"
                description="Update your account password"
                icon={<Key className="h-5 w-5" />}
              >
                <PasswordChangeForm onSubmit={handleAccountUpdate} />
              </SettingsSection>

              <SettingsSection
                title="Update Username"
                description="Change your display name"
                icon={<UserRound className="h-5 w-5" />}
              >
                <UsernameChangeForm onSubmit={handleAccountUpdate} currentUsername={account?.username ?? name ?? ''} />
              </SettingsSection>

              <SettingsSection
                title="Account Status"
                description="Deactivate or delete your account"
                icon={<Shield className="h-5 w-5" />}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-er-900/50">
                    <div>
                      <p className="font-medium text-ink-50">Deactivate Account</p>
                      <p className="text-caption text-ink-400 mt-0.5">Temporarily disable your account. You can reactivate by logging in again.</p>
                    </div>
                    <DeactivateAccountButton onSubmit={handleAccountUpdate} />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl border border-red-500/20 bg-red-500/5">
                    <div>
                      <p className="font-medium text-red-200">Delete Account</p>
                      <p className="text-caption text-red-300/80 mt-0.5">Permanently delete your account and all data. This action cannot be undone.</p>
                    </div>
                    <DeleteAccountButton onSubmit={handleAccountUpdate} />
                  </div>
                </div>
              </SettingsSection>
            </div>
          )}

          {/* Privacy & Security Tab */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <SettingsSection
                title="Profile Visibility"
                description="Control who can see your profile information"
                icon={<Eye className="h-5 w-5" />}
              >
                <SettingRow
                  label="Profile Visibility"
                  description="Who can view your profile and activity"
                  icon={<Users className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.profileVisibility || 'CONNECTIONS'}
                    onChange={(e) => updatePreference('profileVisibility', e.target.value)}
                    options={[
                      { value: 'PUBLIC', label: 'Public - Everyone' },
                      { value: 'CONNECTIONS', label: 'Connections Only' },
                      { value: 'PRIVATE', label: 'Private - Only Me' },
                    ]}
                  />
                </SettingRow>

                <SettingRow
                  label="Show Email Address"
                  description="Display your email on your public profile"
                  icon={<Mail className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.showEmail || false}
                    onChange={(e) => updatePreference('showEmail', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Show Contact Information"
                  description="Display GitHub, LinkedIn, and other contact links"
                  icon={<Globe className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.showContactInfo || false}
                    onChange={(e) => updatePreference('showContactInfo', e.target.checked)}
                  />
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Connection Controls"
                description="Manage who can interact with you"
                icon={<Users className="h-5 w-5" />}
              >
                <SettingRow
                  label="Connection Requests From"
                  description="Who can send you connection requests"
                  icon={<UserPlus className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.connectionRequestsFrom || 'EVERYONE'}
                    onChange={(e) => updatePreference('connectionRequestsFrom', e.target.value)}
                    options={[
                      { value: 'EVERYONE', label: 'Everyone' },
                      { value: 'CONNECTIONS_ONLY', label: 'Connections Only' },
                      { value: 'NO_ONE', label: 'No One' },
                    ]}
                  />
                </SettingRow>

                <SettingRow
                  label="Team Invitations From"
                  description="Who can invite you to teams"
                  icon={<MessageSquare className="h-5 w-5" />}
                >
                  <Select
                    value={preferences?.teamInvitesFrom || 'EVERYONE'}
                    onChange={(e) => updatePreference('teamInvitesFrom', e.target.value)}
                    options={[
                      { value: 'EVERYONE', label: 'Everyone' },
                      { value: 'CONNECTIONS_ONLY', label: 'Connections Only' },
                      { value: 'NO_ONE', label: 'No One' },
                    ]}
                  />
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Security"
                description="Manage your login security"
                icon={<Lock className="h-5 w-5" />}
              >
                <SettingRow
                  label="Active Sessions"
                  description="View and manage devices logged into your account"
                  icon={<Wifi className="h-5 w-5" />}
                >
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('sessions')}>
                    View Sessions
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </SettingRow>

                <SettingRow
                  label="Logout All Devices"
                  description="Sign out from all devices except this one"
                  icon={<LogOut className="h-5 w-5" />}
                >
                  <Button variant="outline" size="sm" onClick={() => logoutAllSessions.mutate()} disabled={logoutAllSessions.isPending}>
                    {logoutAllSessions.isPending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                        Logging out...
                      </>
                    ) : (
                      <>
                        Logout Everywhere
                        <ChevronRight className="h-3.5 w-3.5 ml-1" />
                      </>
                    )}
                  </Button>
                </SettingRow>
              </SettingsSection>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <SettingsSection
                title="Delivery Methods"
                description="How you want to receive notifications"
                icon={<Bell className="h-5 w-5" />}
              >
                <SettingRow
                  label="Email Notifications"
                  description="Receive notifications via email"
                  icon={<Mail className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyEmail ?? true}
                    onChange={(e) => updatePreference('notifyEmail', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="In-App Notifications"
                  description="Show notifications within the application"
                  icon={<Globe className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyInApp ?? true}
                    onChange={(e) => updatePreference('notifyInApp', e.target.checked)}
                  />
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Notification Types"
                description="Choose which events trigger notifications"
                icon={<MessageSquare className="h-5 w-5" />}
              >
                <SettingRow
                  label="Connection Requests"
                  description="When someone sends you a connection request"
                  icon={<UserPlus className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyConnectionRequests ?? true}
                    onChange={(e) => updatePreference('notifyConnectionRequests', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Accepted Connections"
                  description="When someone accepts your connection request"
                  icon={<UserCheck className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyAcceptedConnections ?? true}
                    onChange={(e) => updatePreference('notifyAcceptedConnections', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Team Invitations"
                  description="When you're invited to join a team"
                  icon={<Users className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyTeamInvitations ?? true}
                    onChange={(e) => updatePreference('notifyTeamInvitations', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Team Application Updates"
                  description="Status changes on your team applications"
                  icon={<FileText className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyTeamApplicationUpdates ?? true}
                    onChange={(e) => updatePreference('notifyTeamApplicationUpdates', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Hackathon Announcements"
                  description="New hackathons and competitions"
                  icon={<Globe className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyHackathonAnnouncements ?? true}
                    onChange={(e) => updatePreference('notifyHackathonAnnouncements', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Event Reminders"
                  description="Upcoming events you've RSVP'd to"
                  icon={<Clock className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyEventReminders ?? true}
                    onChange={(e) => updatePreference('notifyEventReminders', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Platform Announcements"
                  description="Important updates from Campus Connect"
                  icon={<Info className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.notifyPlatformAnnouncements ?? true}
                    onChange={(e) => updatePreference('notifyPlatformAnnouncements', e.target.checked)}
                  />
                </SettingRow>
              </SettingsSection>
            </div>
          )}

          {/* Accessibility Tab */}
          {activeTab === 'accessibility' && (
            <div className="space-y-6">
              <SettingsSection
                title="Visual Accessibility"
                description="Adjust visual presentation for better readability"
                icon={<Accessibility className="h-5 w-5" />}
              >
                <SettingRow
                  label="Larger Text"
                  description="Increase base font size across the application"
                  icon={<Type className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.largerText || false}
                    onChange={(e) => updatePreference('largerText', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="High Contrast Mode"
                  description="Increase color contrast for better visibility"
                  icon={<Sun className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.highContrast || false}
                    onChange={(e) => updatePreference('highContrast', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Reduce Motion"
                  description="Minimize animations and transitions"
                  icon={<Move className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.reduceMotion || false}
                    onChange={(e) => updatePreference('reduceMotion', e.target.checked)}
                  />
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Navigation & Interaction"
                description="Keyboard and screen reader optimizations"
                icon={<Keyboard className="h-5 w-5" />}
              >
                <SettingRow
                  label="Keyboard Navigation"
                  description="Enhanced focus indicators and keyboard shortcuts"
                  icon={<Keyboard className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.keyboardNavigation || false}
                    onChange={(e) => updatePreference('keyboardNavigation', e.target.checked)}
                  />
                </SettingRow>

                <SettingRow
                  label="Screen Reader Optimized"
                  description="Additional ARIA labels and semantic structure"
                  icon={<Accessibility className="h-5 w-5" />}
                >
                  <Switch
                    checked={preferences?.screenReaderOptimized || false}
                    onChange={(e) => updatePreference('screenReaderOptimized', e.target.checked)}
                  />
                </SettingRow>
              </SettingsSection>
            </div>
          )}

          {/* Active Sessions Tab */}
          {activeTab === 'sessions' && (
            <div className="space-y-6">
              <SettingsSection
                title="Active Sessions"
                description="Manage devices currently logged into your account"
                icon={<Wifi className="h-5 w-5" />}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-er-800">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-er-500/15 flex items-center justify-center text-er-300">
                        <Monitor className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium text-ink-50">Current Session</p>
                        <p className="text-caption text-ink-400">This device • Active now</p>
                      </div>
                    </div>
                    <Badge variant="success" size="sm">Current</Badge>
                  </div>
                </div>
                <p className="text-caption text-ink-400 text-center py-4">
                  Session management for other devices will be available once multi-session tracking is implemented.
                </p>
              </SettingsSection>
            </div>
          )}

          {/* Data & Support Tab */}
          {activeTab === 'data' && (
            <div className="space-y-6">
              <SettingsSection
                title="Your Data"
                description="Download or manage your personal data"
                icon={<Database className="h-5 w-5" />}
              >
                <SettingRow
                  label="Download My Data"
                  description="Get a copy of all your account data in JSON format"
                  icon={<Download className="h-5 w-5" />}
                >
                  <Button variant="outline" size="sm" onClick={() => window.open('/settings/data/download', '_blank')}>
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Download Data
                  </Button>
                </SettingRow>

                <SettingRow
                  label="Privacy Policy"
                  description="Read our privacy policy"
                  icon={<FileText className="h-5 w-5" />}
                >
                  <Button variant="ghost" size="sm" onClick={() => window.open('/privacy', '_blank')}>
                    View Policy
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </SettingRow>

                <SettingRow
                  label="Terms & Conditions"
                  description="Read our terms of service"
                  icon={<FileText className="h-5 w-5" />}
                >
                  <Button variant="ghost" size="sm" onClick={() => window.open('/terms', '_blank')}>
                    View Terms
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Support"
                description="Get help or report issues"
                icon={<HelpCircle className="h-5 w-5" />}
              >
                <SettingRow
                  label="Report a Problem"
                  description="Report a bug or issue with the platform"
                  icon={<AlertTriangle className="h-5 w-5" />}
                >
                  <Button variant="outline" size="sm" onClick={() => window.open('/support/report', '_blank')}>
                    Report Issue
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </SettingRow>

                <SettingRow
                  label="Contact Support"
                  description="Get in touch with our support team"
                  icon={<MessageSquare className="h-5 w-5" />}
                >
                  <Button variant="outline" size="sm" onClick={() => window.open('/support/contact', '_blank')}>
                    Contact Us
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </SettingRow>
              </SettingsSection>

              <SettingsSection
                title="Sign Out"
                description="End your current session"
                icon={<LogOut className="h-5 w-5" />}
              >
                <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-er-800">
                  <div>
                    <p className="font-medium text-ink-50">Sign Out</p>
                    <p className="text-caption text-ink-400 mt-0.5">End your current session and return to the login page</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleSignOut}>
                    <LogOut className="h-3.5 w-3.5 mr-1" />
                    Sign Out
                  </Button>
                </div>
              </SettingsSection>
            </div>
          )}
        </main>
      </div>
    </PageContainer>
  )
}

// ============ Form Components ============

interface FormProps {
  onSubmit: (endpoint: string, body: object) => void
}

function EmailChangeForm({ onSubmit }: FormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await onSubmit('/settings/account/email', { email, password })
      setEmail('')
      setPassword('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update email')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">New Email Address</label>
        <Input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Current Password</label>
        <Input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
        />
      </div>
      {error && <p className="text-caption text-red-400">{error}</p>}
      <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
        Update Email
      </Button>
    </form>
  )
}

function PasswordChangeForm({ onSubmit }: FormProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit('/settings/account/password', { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Current Password</label>
        <Input
          type="password"
          value={currentPassword}
          onChange={e => setCurrentPassword(e.target.value)}
          placeholder="Enter current password"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">New Password</label>
        <Input
          type="password"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          placeholder="At least 6 characters"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Confirm New Password</label>
        <Input
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Confirm new password"
          required
        />
      </div>
      {error && <p className="text-caption text-red-400">{error}</p>}
      <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
        Change Password
      </Button>
    </form>
  )
}

function UsernameChangeForm({ onSubmit, currentUsername }: FormProps & { currentUsername: string }) {
  const [username, setUsername] = useState(currentUsername)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (username.trim() === currentUsername.trim()) {
      setError('Username is unchanged')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit('/settings/account/username', { username: username.trim() })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update username')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">New Username</label>
        <Input
          value={username}
          onChange={e => setUsername(e.target.value)}
          placeholder="Enter new username"
          required
        />
      </div>
      {error && <p className="text-caption text-red-400">{error}</p>}
      <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
        Update Username
      </Button>
    </form>
  )
}

function DeactivateAccountButton({ onSubmit }: FormProps) {
  const [password, setPassword] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await onSubmit('/settings/account/deactivate', { password })
      setPassword('')
      setShowConfirm(false)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate account')
    } finally {
      setSubmitting(false)
    }
  }

  if (!showConfirm) {
    return (
      <Button variant="outline" size="sm" onClick={() => setShowConfirm(true)}>
        Deactivate Account
      </Button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3">
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Confirm Password</label>
        <Input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter password to confirm"
          required
          autoFocus
        />
      </div>
      {error && <p className="text-caption text-red-400">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" size="sm" loading={submitting} disabled={submitting}>
          Deactivate
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setShowConfirm(false); setPassword(''); setError(null) }}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function DeleteAccountButton({ onSubmit }: FormProps) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (confirmation !== 'DELETE MY ACCOUNT') {
      setError('Please type "DELETE MY ACCOUNT" to confirm')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit('/settings/account/delete', { password, confirmation })
      setPassword('')
      setConfirmation('')
      setShowConfirm(false)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete account')
    } finally {
      setSubmitting(false)
    }
  }

  if (!showConfirm) {
    return (
      <Button variant="outline" size="sm" className="border-red-500/30 text-red-300 hover:bg-red-500/10" onClick={() => setShowConfirm(true)}>
        Delete Account
      </Button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3">
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Password</label>
        <Input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter password"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Type "DELETE MY ACCOUNT" to confirm</label>
        <Input
          value={confirmation}
          onChange={e => setConfirmation(e.target.value)}
          placeholder="DELETE MY ACCOUNT"
          required
        />
      </div>
      {error && <p className="text-caption text-red-400">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" size="sm" loading={submitting} disabled={submitting}>
          Delete Permanently
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setShowConfirm(false); setPassword(''); setConfirmation(''); setError(null) }}>
          Cancel
        </Button>
      </div>
    </form>
  )
}