'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { Avatar } from '@/components/common/Avatar';
import { TeamMember, TeamMemberRole } from '@/types';
import { cn } from '@/lib/utils';
import {
  User,
  Users,
  UserPlus,
  Settings,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ChevronRight,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Crown,
  Plug,
  Key,
  Smartphone,
  Monitor,
  LogOut,
  Eye,
  EyeOff,
  Building,
  Sliders,
  Sun,
  Moon,
  Bell,
  BellOff,
  Volume2,
  VolumeX,
  Keyboard,
  LayoutGrid,
  UserCircle,
} from 'lucide-react';
import { GitHubSettings } from './GitHubSettings';
import { WorkspaceSection } from './WorkspaceSection';

type SettingsTab = 'profile' | 'preferences' | 'teams' | 'workspace' | 'security' | 'integrations';

interface TeamWithMembers {
  id: string;
  name: string;
  key: string;
  color: string;
  icon?: string;
  members: TeamMember[];
  member_count: number;
}

export function SettingsView() {
  const { users, teams } = useStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [selectedUser] = useState(users[0]); // For demo, use first user
  const [teamsWithMembers, setTeamsWithMembers] = useState<TeamWithMembers[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch teams with member details
  useEffect(() => {
    async function fetchTeamsWithMembers() {
      setIsLoading(true);
      try {
        const teamsData = await Promise.all(
          teams.map(async (team) => {
            const res = await fetch(`/api/teams/${team.id}`);
            const data = await res.json();
            return data as TeamWithMembers;
          })
        );
        setTeamsWithMembers(teamsData);
      } catch (error) {
        console.error('Error fetching teams:', error);
      } finally {
        setIsLoading(false);
      }
    }
    if (teams.length > 0) {
      fetchTeamsWithMembers();
    }
  }, [teams]);

  const tabs = [
    { id: 'profile' as const, name: 'Profile', icon: User },
    { id: 'preferences' as const, name: 'Preferences', icon: Sliders },
    { id: 'teams' as const, name: 'Teams', icon: Users },
    { id: 'workspace' as const, name: 'Workspace', icon: Building },
    { id: 'security' as const, name: 'Security', icon: ShieldAlert },
    { id: 'integrations' as const, name: 'Integrations', icon: Plug },
  ];

  return (
    <div className="flex flex-col h-full bg-[var(--background)]">
      {/* Header */}
      <header className="flex items-center h-12 px-4 border-b border-[var(--border)]">
        <Settings className="w-4 h-4 mr-2 text-[var(--muted)]" />
        <h1 className="text-sm font-medium">Settings</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav className="w-48 border-r border-[var(--border)] p-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 w-full px-3 py-2 text-sm rounded transition-colors',
                activeTab === tab.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)]'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.name}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'profile' && selectedUser && (
            <ProfileSection user={selectedUser} />
          )}
          {activeTab === 'preferences' && (
            <PreferencesSection />
          )}
          {activeTab === 'teams' && (
            <TeamsSection
              teams={teamsWithMembers}
              users={users}
              isLoading={isLoading}
              onRefresh={async () => {
                const teamsData = await Promise.all(
                  teams.map(async (team) => {
                    const res = await fetch(`/api/teams/${team.id}`);
                    return res.json();
                  })
                );
                setTeamsWithMembers(teamsData);
              }}
            />
          )}
          {activeTab === 'workspace' && (
            <WorkspaceSection />
          )}
          {activeTab === 'security' && selectedUser && (
            <SecuritySection userId={selectedUser.id} />
          )}
          {activeTab === 'integrations' && (
            <div className="max-w-3xl">
              <h2 className="text-lg font-semibold mb-6">Integrations</h2>
              <GitHubSettings />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProfileSectionProps {
  user: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}

function ProfileSection({ user }: ProfileSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold mb-6">Profile</h2>

      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <div className="flex items-start gap-6">
          <div className="relative">
            <Avatar name={user.name} src={user.avatar} size="lg" className="w-20 h-20 text-2xl" />
            <button className="absolute bottom-0 right-0 p-1.5 bg-[var(--card)] border border-[var(--border)] rounded-full hover:bg-[var(--card-hover)] transition-colors">
              <Edit2 className="w-3 h-3" />
            </button>
          </div>

          <div className="flex-1 space-y-4">
            {isEditing ? (
              <>
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setName(user.name);
                      setEmail(user.email);
                      setIsEditing(false);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1">Name</label>
                  <p className="text-sm">{user.name}</p>
                </div>
                <div>
                  <label className="block text-xs text-[var(--muted)] mb-1">Email</label>
                  <p className="text-sm">{user.email}</p>
                </div>
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Profile
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Preferences Section Component
function PreferencesSection() {
  const { preferences, setTheme, setCompactMode, setShowAvatars, setDesktopNotifications, setSoundNotifications, setKeyboardShortcuts } = useStore();

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold mb-6">Preferences</h2>

      {/* Appearance Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Sun className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Appearance</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Theme</p>
              <p className="text-xs text-[var(--muted)]">Choose your preferred color scheme</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('light')}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 text-sm rounded transition-colors',
                  preferences.theme === 'light'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--card-hover)]'
                )}
              >
                <Sun className="w-4 h-4" />
                Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 text-sm rounded transition-colors',
                  preferences.theme === 'dark'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--card-hover)]'
                )}
              >
                <Moon className="w-4 h-4" />
                Dark
              </button>
              <button
                onClick={() => setTheme('system')}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 text-sm rounded transition-colors',
                  preferences.theme === 'system'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--card-hover)]'
                )}
              >
                System
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Compact Mode</p>
              <p className="text-xs text-[var(--muted)]">Reduce spacing for more content</p>
            </div>
            <button
              onClick={() => setCompactMode(!preferences.compactMode)}
              className={cn(
                'relative w-10 h-6 rounded-full transition-colors',
                preferences.compactMode ? 'bg-[var(--accent)]' : 'bg-[var(--muted)]'
              )}
            >
              <span
                className={cn(
                  'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                  preferences.compactMode && 'translate-x-4'
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCircle className="w-4 h-4 text-[var(--muted)]" />
              <div>
                <p className="text-sm font-medium">Show Avatars</p>
                <p className="text-xs text-[var(--muted)]">Display user avatars in lists</p>
              </div>
            </div>
            <button
              onClick={() => setShowAvatars(!preferences.showAvatars)}
              className={cn(
                'relative w-10 h-6 rounded-full transition-colors',
                preferences.showAvatars ? 'bg-[var(--accent)]' : 'bg-[var(--muted)]'
              )}
            >
              <span
                className={cn(
                  'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                  preferences.showAvatars && 'translate-x-4'
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Notifications</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {preferences.notifications?.desktop ? (
                <Bell className="w-4 h-4 text-[var(--muted)]" />
              ) : (
                <BellOff className="w-4 h-4 text-[var(--muted)]" />
              )}
              <div>
                <p className="text-sm font-medium">Desktop Notifications</p>
                <p className="text-xs text-[var(--muted)]">Show browser notifications</p>
              </div>
            </div>
            <button
              onClick={() => setDesktopNotifications(!preferences.notifications?.desktop)}
              className={cn(
                'relative w-10 h-6 rounded-full transition-colors',
                preferences.notifications?.desktop ? 'bg-[var(--accent)]' : 'bg-[var(--muted)]'
              )}
            >
              <span
                className={cn(
                  'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                  preferences.notifications?.desktop && 'translate-x-4'
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {preferences.notifications?.sound ? (
                <Volume2 className="w-4 h-4 text-[var(--muted)]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--muted)]" />
              )}
              <div>
                <p className="text-sm font-medium">Sound Notifications</p>
                <p className="text-xs text-[var(--muted)]">Play sounds for notifications</p>
              </div>
            </div>
            <button
              onClick={() => setSoundNotifications(!preferences.notifications?.sound)}
              className={cn(
                'relative w-10 h-6 rounded-full transition-colors',
                preferences.notifications?.sound ? 'bg-[var(--accent)]' : 'bg-[var(--muted)]'
              )}
            >
              <span
                className={cn(
                  'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                  preferences.notifications?.sound && 'translate-x-4'
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Keyboard className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Keyboard</h3>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Keyboard Shortcuts</p>
            <p className="text-xs text-[var(--muted)]">Enable keyboard shortcuts</p>
          </div>
          <button
            onClick={() => setKeyboardShortcuts(!preferences.keyboardShortcuts)}
            className={cn(
              'relative w-10 h-6 rounded-full transition-colors',
              preferences.keyboardShortcuts ? 'bg-[var(--accent)]' : 'bg-[var(--muted)]'
            )}
          >
            <span
              className={cn(
                'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                preferences.keyboardShortcuts && 'translate-x-4'
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

interface TeamsSectionProps {
  teams: TeamWithMembers[];
  users: { id: string; name: string; email: string; avatar?: string }[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

function TeamsSection({ teams, users, isLoading, onRefresh }: TeamsSectionProps) {
  const { fetchUsers } = useStore();
  const [expandedTeam, setExpandedTeam] = useState<string | null>(teams[0]?.id || null);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamKey, setNewTeamKey] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#6366f1');

  // Invite user state
  const [isInvitingUser, setIsInvitingUser] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteTeamId, setInviteTeamId] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamMemberRole>('member');
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  const handleInviteUser = async () => {
    if (!inviteName || !inviteEmail) return;

    setIsInviting(true);
    setInviteError('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inviteName,
          email: inviteEmail,
          teamId: inviteTeamId || undefined,
          role: inviteTeamId ? inviteRole : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setInviteError(data.error || 'Failed to create user');
        return;
      }

      setInviteName('');
      setInviteEmail('');
      setInviteTeamId('');
      setInviteRole('member');
      setIsInvitingUser(false);
      // Refresh users list and teams
      fetchUsers();
      onRefresh();
    } catch (error) {
      console.error('Error inviting user:', error);
      setInviteError('Failed to create user');
    } finally {
      setIsInviting(false);
    }
  };

  const handleCreateTeam = async () => {
    if (!newTeamName || !newTeamKey) return;

    try {
      await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTeamName,
          key: newTeamKey,
          color: newTeamColor,
        }),
      });
      setNewTeamName('');
      setNewTeamKey('');
      setNewTeamColor('#6366f1');
      setIsCreatingTeam(false);
      onRefresh();
    } catch (error) {
      console.error('Error creating team:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Teams</h2>
        </div>
        <div className="text-sm text-[var(--muted)]">Loading teams...</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold">Teams</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setIsInvitingUser(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--card)] hover:bg-[var(--card-hover)] border border-[var(--border)] rounded transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Invite User
          </button>
          <button
            onClick={() => setIsCreatingTeam(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Team
          </button>
        </div>
      </div>

      {/* Invite User Form */}
      {isInvitingUser && (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4 mb-4">
          <h3 className="text-sm font-medium mb-4">Invite New User</h3>
          {inviteError && (
            <div className="mb-4 p-2 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-500">
              {inviteError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Name *</label>
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Email *</label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Initial Team (optional)</label>
              <select
                value={inviteTeamId}
                onChange={(e) => setInviteTeamId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">No team</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
            {inviteTeamId && (
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Role in Team</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as TeamMemberRole)}
                  className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleInviteUser}
              disabled={!inviteName || !inviteEmail || isInviting}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {isInviting ? 'Creating...' : 'Create User'}
            </button>
            <button
              onClick={() => {
                setIsInvitingUser(false);
                setInviteName('');
                setInviteEmail('');
                setInviteTeamId('');
                setInviteRole('member');
                setInviteError('');
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {isCreatingTeam && (
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4 mb-4">
          <h3 className="text-sm font-medium mb-4">Create New Team</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Team Name</label>
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Engineering"
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Key</label>
              <input
                type="text"
                value={newTeamKey}
                onChange={(e) => setNewTeamKey(e.target.value.toUpperCase())}
                placeholder="ENG"
                maxLength={5}
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs text-[var(--muted)] mb-1">Color</label>
            <div className="flex gap-2">
              {['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#22c55e', '#14b8a6', '#3b82f6'].map((color) => (
                <button
                  key={color}
                  onClick={() => setNewTeamColor(color)}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-colors',
                    newTeamColor === color ? 'border-white' : 'border-transparent'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreateTeam}
              disabled={!newTeamName || !newTeamKey}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              Create Team
            </button>
            <button
              onClick={() => {
                setIsCreatingTeam(false);
                setNewTeamName('');
                setNewTeamKey('');
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {teams.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            users={users}
            isExpanded={expandedTeam === team.id}
            onToggle={() => setExpandedTeam(expandedTeam === team.id ? null : team.id)}
            onRefresh={onRefresh}
          />
        ))}
      </div>
    </div>
  );
}

interface TeamCardProps {
  team: TeamWithMembers;
  users: { id: string; name: string; email: string; avatar?: string }[];
  isExpanded: boolean;
  onToggle: () => void;
  onRefresh: () => Promise<void>;
}

function TeamCard({ team, users, isExpanded, onToggle, onRefresh }: TeamCardProps) {
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<TeamMemberRole>('member');

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(team.name);
  const [editKey, setEditKey] = useState(team.key);
  const [editColor, setEditColor] = useState(team.color);
  const [isSaving, setIsSaving] = useState(false);

  // Delete state
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const existingMemberIds = new Set(team.members?.map((m) => m.id) || []);
  const availableUsers = users.filter((u) => !existingMemberIds.has(u.id));

  const handleEditTeam = async () => {
    if (!editName || !editKey) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/teams/${team.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          key: editKey,
          color: editColor,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to update team');
        return;
      }

      setIsEditing(false);
      onRefresh();
    } catch (error) {
      console.error('Error updating team:', error);
      alert('Failed to update team');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTeam = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/teams/${team.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to delete team');
        return;
      }

      setShowDeleteConfirm(false);
      onRefresh();
    } catch (error) {
      console.error('Error deleting team:', error);
      alert('Failed to delete team');
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelEdit = () => {
    setEditName(team.name);
    setEditKey(team.key);
    setEditColor(team.color);
    setIsEditing(false);
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return;

    try {
      await fetch(`/api/teams/${team.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          role: selectedRole,
        }),
      });
      setSelectedUserId('');
      setSelectedRole('member');
      setIsAddingMember(false);
      onRefresh();
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    try {
      await fetch(`/api/teams/${team.id}/members?userId=${userId}`, {
        method: 'DELETE',
      });
      onRefresh();
    } catch (error) {
      console.error('Error removing member:', error);
    }
  };

  const handleUpdateRole = async (userId: string, role: TeamMemberRole) => {
    try {
      await fetch(`/api/teams/${team.id}/members`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      onRefresh();
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  const getRoleIcon = (role: TeamMemberRole) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-3 h-3 text-amber-500" />;
      case 'admin':
        return <ShieldCheck className="w-3 h-3 text-blue-500" />;
      default:
        return <Shield className="w-3 h-3 text-[var(--muted)]" />;
    }
  };

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] overflow-hidden">
      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Team</h3>
            <p className="text-sm text-[var(--muted)] mb-4">
              Are you sure you want to delete <strong>{team.name}</strong>? This action cannot be undone.
            </p>
            <p className="text-sm text-amber-500 mb-4">
              Warning: Issues associated with this team will be orphaned and team members will be removed.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTeam}
                disabled={isDeleting}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Team'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Header */}
      <div className="flex items-center gap-3 w-full p-4 hover:bg-[var(--card-hover)] transition-colors">
        <button onClick={onToggle} className="flex-shrink-0">
          <ChevronRight
            className={cn(
              'w-4 h-4 text-[var(--muted)] transition-transform',
              isExpanded && 'rotate-90'
            )}
          />
        </button>
        <button onClick={onToggle} className="flex items-center gap-3 flex-1 text-left">
          <div
            className="w-8 h-8 rounded flex items-center justify-center text-sm font-semibold text-white"
            style={{ backgroundColor: team.color }}
          >
            {team.key[0]}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{team.name}</p>
            <p className="text-xs text-[var(--muted)]">
              {team.key} - {team.members?.length || 0} members
            </p>
          </div>
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            title="Edit team"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteConfirm(true);
            }}
            className="p-1.5 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
            title="Delete team"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Edit Team Form */}
      {isEditing && (
        <div className="border-t border-[var(--border)] p-4 bg-[var(--background)]">
          <h4 className="text-sm font-medium mb-4">Edit Team</h4>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Team Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--card)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Key</label>
              <input
                type="text"
                value={editKey}
                onChange={(e) => setEditKey(e.target.value.toUpperCase())}
                maxLength={5}
                className="w-full px-3 py-2 text-sm bg-[var(--card)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs text-[var(--muted)] mb-1">Color</label>
            <div className="flex gap-2">
              {['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#22c55e', '#14b8a6', '#3b82f6'].map((color) => (
                <button
                  key={color}
                  onClick={() => setEditColor(color)}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-colors',
                    editColor === color ? 'border-white' : 'border-transparent'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleEditTeam}
              disabled={!editName || !editKey || isSaving}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              onClick={cancelEdit}
              disabled={isSaving}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {isExpanded && (
        <div className="border-t border-[var(--border)] p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-medium">Members</h4>
            {availableUsers.length > 0 && (
              <button
                onClick={() => setIsAddingMember(true)}
                className="flex items-center gap-1 px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add Member
              </button>
            )}
          </div>

          {isAddingMember && (
            <div className="flex items-center gap-2 mb-4 p-3 bg-[var(--background)] rounded border border-[var(--border)]">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="flex-1 px-2 py-1.5 text-sm bg-[var(--card)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">Select a user...</option>
                {availableUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as TeamMemberRole)}
                className="px-2 py-1.5 text-sm bg-[var(--card)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
              <button
                onClick={handleAddMember}
                disabled={!selectedUserId}
                className="p-1.5 text-[var(--accent)] hover:bg-[var(--accent)]/10 rounded transition-colors disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setIsAddingMember(false);
                  setSelectedUserId('');
                }}
                className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="space-y-2">
            {team.members?.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-3 p-2 rounded hover:bg-[var(--card-hover)] transition-colors"
              >
                <Avatar name={member.name} src={member.avatar} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{member.name}</p>
                  <p className="text-xs text-[var(--muted)] truncate">{member.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={member.role}
                    onChange={(e) => handleUpdateRole(member.id, e.target.value as TeamMemberRole)}
                    className="px-2 py-1 text-xs bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                    <option value="owner">Owner</option>
                  </select>
                  {getRoleIcon(member.role)}
                  <button
                    onClick={() => handleRemoveMember(member.id)}
                    className="p-1 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Security Section Component
interface SecuritySectionProps {
  userId: string;
}

function SecuritySection({ userId }: SecuritySectionProps) {
  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setPasswordError(data.error || 'Failed to change password');
        return;
      }

      setPasswordSuccess('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Error changing password:', error);
      setPasswordError('Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSignOutAllSessions = () => {
    // Visual only for demo
    alert('This would sign out all other sessions. (Demo only)');
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold mb-6">Security</h2>

      {/* Change Password Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Key className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Change Password</h3>
        </div>
        <p className="text-xs text-[var(--muted)] mb-4">
          Update your password to keep your account secure.
        </p>

        {passwordError && (
          <div className="mb-4 p-2 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-500">
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div className="mb-4 p-2 bg-green-500/10 border border-green-500/20 rounded text-sm text-green-500">
            {passwordSuccess}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Current Password</label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">New Password</label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Confirm New Password</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            onClick={handleChangePassword}
            disabled={isChangingPassword}
            className="flex items-center gap-1 px-4 py-2 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50"
          >
            {isChangingPassword ? 'Saving...' : 'Save Password'}
          </button>
        </div>
      </div>

      {/* Sessions Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Monitor className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Active Sessions</h3>
        </div>
        <p className="text-xs text-[var(--muted)] mb-4">
          Manage your active sessions across devices.
        </p>

        <div className="space-y-3 mb-4">
          {/* Current Session */}
          <div className="flex items-center gap-3 p-3 bg-[var(--background)] rounded border border-[var(--border)]">
            <Monitor className="w-5 h-5 text-green-500" />
            <div className="flex-1">
              <p className="text-sm font-medium">Current Session</p>
              <p className="text-xs text-[var(--muted)]">
                {typeof window !== 'undefined' ? navigator.userAgent.split(' ').slice(0, 3).join(' ') : 'Browser'} - Active now
              </p>
            </div>
            <span className="px-2 py-0.5 text-xs bg-green-500/10 text-green-500 rounded">
              Current
            </span>
          </div>

          {/* Example other session (visual only) */}
          <div className="flex items-center gap-3 p-3 bg-[var(--background)] rounded border border-[var(--border)]">
            <Smartphone className="w-5 h-5 text-[var(--muted)]" />
            <div className="flex-1">
              <p className="text-sm font-medium">Mobile Device</p>
              <p className="text-xs text-[var(--muted)]">
                iPhone - Last active 2 hours ago
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleSignOutAllSessions}
          className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-500 hover:bg-red-500/10 rounded transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out of all other sessions
        </button>
      </div>

      {/* Two-Factor Authentication Section */}
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Smartphone className="w-5 h-5 text-[var(--muted)]" />
          <h3 className="text-sm font-medium">Two-Factor Authentication</h3>
        </div>
        <p className="text-xs text-[var(--muted)] mb-4">
          Add an extra layer of security to your account using two-factor authentication.
        </p>

        <div className="flex items-center justify-between p-4 bg-[var(--background)] rounded border border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center',
              twoFactorEnabled ? 'bg-green-500/10' : 'bg-[var(--card)]'
            )}>
              <ShieldCheck className={cn(
                'w-5 h-5',
                twoFactorEnabled ? 'text-green-500' : 'text-[var(--muted)]'
              )} />
            </div>
            <div>
              <p className="text-sm font-medium">
                {twoFactorEnabled ? '2FA Enabled' : '2FA Disabled'}
              </p>
              <p className="text-xs text-[var(--muted)]">
                {twoFactorEnabled
                  ? 'Your account is protected with 2FA'
                  : 'Enable 2FA for enhanced security'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (!twoFactorEnabled) {
                alert('This would open a 2FA setup flow with QR code. (Coming soon - Demo only)');
              } else {
                setTwoFactorEnabled(false);
              }
            }}
            className={cn(
              'px-4 py-2 text-sm rounded transition-colors',
              twoFactorEnabled
                ? 'text-red-500 hover:bg-red-500/10'
                : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
            )}
          >
            {twoFactorEnabled ? 'Disable' : 'Enable'}
          </button>
        </div>

        <p className="mt-4 text-xs text-amber-500 flex items-center gap-1">
          <ShieldAlert className="w-3 h-3" />
          Two-factor authentication setup coming soon
        </p>
      </div>
    </div>
  );
}
