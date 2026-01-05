'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { GitHubRepo, GitHubAutomation } from '@/types';
import { cn } from '@/lib/utils';
import {
  Github,
  Plus,
  Trash2,
  Check,
  X,
  GitBranch,
  GitPullRequest,
  GitMerge,
  Settings,
  ExternalLink,
  Loader2,
} from 'lucide-react';

export function GitHubSettings() {
  const { teams } = useStore();
  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id || '');
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [automation, setAutomation] = useState<GitHubAutomation>({
    teamId: selectedTeamId,
    autoAssignOnBranch: false,
    autoProgressOnBranch: false,
    autoDoneOnMerge: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingAutomation, setIsSavingAutomation] = useState(false);

  // Connect repo form state
  const [isConnecting, setIsConnecting] = useState(false);
  const [newRepoOwner, setNewRepoOwner] = useState('');
  const [newRepoName, setNewRepoName] = useState('');
  const [connectError, setConnectError] = useState('');

  // Fetch repos and automation settings
  const fetchData = useCallback(async () => {
    if (!selectedTeamId) return;
    setIsLoading(true);
    try {
      const [reposRes, automationRes] = await Promise.all([
        fetch(`/api/github/repos?teamId=${selectedTeamId}`),
        fetch(`/api/github/automations?teamId=${selectedTeamId}`),
      ]);

      if (reposRes.ok) {
        const reposData = await reposRes.json();
        setRepos(reposData);
      }
      if (automationRes.ok) {
        const automationData = await automationRes.json();
        setAutomation(automationData);
      }
    } catch (error) {
      console.error('Failed to fetch GitHub settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle connecting a new repo
  const handleConnectRepo = async () => {
    if (!newRepoOwner || !newRepoName || !selectedTeamId) return;

    setConnectError('');
    try {
      const response = await fetch('/api/github/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: selectedTeamId,
          repoOwner: newRepoOwner,
          repoName: newRepoName,
        }),
      });

      if (response.ok) {
        const newRepo = await response.json();
        setRepos((prev) => [...prev, newRepo]);
        setIsConnecting(false);
        setNewRepoOwner('');
        setNewRepoName('');
      } else {
        const error = await response.json();
        setConnectError(error.error || 'Failed to connect repository');
      }
    } catch (error) {
      console.error('Failed to connect repo:', error);
      setConnectError('Failed to connect repository');
    }
  };

  // Handle disconnecting a repo
  const handleDisconnectRepo = async (repoId: string) => {
    try {
      const response = await fetch(`/api/github/repos/${repoId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setRepos((prev) => prev.filter((r) => r.id !== repoId));
      }
    } catch (error) {
      console.error('Failed to disconnect repo:', error);
    }
  };

  // Handle automation toggle changes
  const handleAutomationChange = async (key: keyof GitHubAutomation, value: boolean) => {
    const newAutomation = { ...automation, [key]: value };
    setAutomation(newAutomation);
    setIsSavingAutomation(true);

    try {
      await fetch('/api/github/automations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAutomation),
      });
    } catch (error) {
      console.error('Failed to update automation settings:', error);
      // Revert on error
      setAutomation(automation);
    } finally {
      setIsSavingAutomation(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Team selector */}
      {teams.length > 1 && (
        <div>
          <label className="block text-sm font-medium mb-2">Team</label>
          <select
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Connected Repositories */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Github className="w-4 h-4" />
            Connected Repositories
          </h3>
          <button
            onClick={() => setIsConnecting(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            Connect Repository
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading...
          </div>
        ) : (
          <>
            {/* Connect repo form */}
            {isConnecting && (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4 space-y-4">
                <h4 className="text-sm font-medium">Connect a GitHub Repository</h4>
                <p className="text-xs text-[var(--muted)]">
                  Enter the repository owner and name (e.g., owner: &quot;facebook&quot;, name: &quot;react&quot;)
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[var(--muted)] mb-1">Owner</label>
                    <input
                      type="text"
                      value={newRepoOwner}
                      onChange={(e) => setNewRepoOwner(e.target.value)}
                      placeholder="e.g., facebook"
                      className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--muted)] mb-1">Repository Name</label>
                    <input
                      type="text"
                      value={newRepoName}
                      onChange={(e) => setNewRepoName(e.target.value)}
                      placeholder="e.g., react"
                      className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
                {connectError && (
                  <p className="text-xs text-red-500">{connectError}</p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setIsConnecting(false);
                      setNewRepoOwner('');
                      setNewRepoName('');
                      setConnectError('');
                    }}
                    className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConnectRepo}
                    disabled={!newRepoOwner || !newRepoName}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4" />
                    Connect
                  </button>
                </div>
              </div>
            )}

            {/* Repos list */}
            {repos.length > 0 ? (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
                {repos.map((repo) => (
                  <div
                    key={repo.id}
                    className="flex items-center justify-between p-4 hover:bg-[var(--card-hover)] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Github className="w-5 h-5 text-[var(--muted)]" />
                      <div>
                        <a
                          href={`https://github.com/${repo.repoOwner}/${repo.repoName}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium hover:text-[var(--accent)] hover:underline flex items-center gap-1"
                        >
                          {repo.repoOwner}/{repo.repoName}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <p className="text-xs text-[var(--muted)]">
                          Connected {new Date(repo.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDisconnectRepo(repo.id)}
                      className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                      title="Disconnect repository"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-8 text-center">
                <Github className="w-12 h-12 mx-auto text-[var(--muted)] mb-4" />
                <p className="text-sm text-[var(--muted)]">
                  No repositories connected yet.
                </p>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Connect a repository to link PRs and commits to issues.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Automation Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Settings className="w-4 h-4" />
          Automation Settings
          {isSavingAutomation && (
            <Loader2 className="w-3 h-3 animate-spin text-[var(--muted)]" />
          )}
        </h3>
        <p className="text-xs text-[var(--muted)]">
          Configure automatic actions based on GitHub activity.
        </p>

        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
          {/* Auto-assign on branch */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--card-hover)]">
                <GitBranch className="w-4 h-4 text-[var(--muted)]" />
              </div>
              <div>
                <p className="text-sm font-medium">Auto-assign on branch creation</p>
                <p className="text-xs text-[var(--muted)]">
                  Automatically assign the issue to the user when they create a branch
                </p>
              </div>
            </div>
            <Toggle
              enabled={automation.autoAssignOnBranch}
              onChange={(value) => handleAutomationChange('autoAssignOnBranch', value)}
            />
          </div>

          {/* Auto-progress on branch/PR */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--card-hover)]">
                <GitPullRequest className="w-4 h-4 text-[var(--muted)]" />
              </div>
              <div>
                <p className="text-sm font-medium">Auto-move to In Progress</p>
                <p className="text-xs text-[var(--muted)]">
                  Automatically move issue to &quot;In Progress&quot; when a branch is created or PR is opened
                </p>
              </div>
            </div>
            <Toggle
              enabled={automation.autoProgressOnBranch}
              onChange={(value) => handleAutomationChange('autoProgressOnBranch', value)}
            />
          </div>

          {/* Auto-done on merge */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--card-hover)]">
                <GitMerge className="w-4 h-4 text-[var(--muted)]" />
              </div>
              <div>
                <p className="text-sm font-medium">Auto-move to Done on merge</p>
                <p className="text-xs text-[var(--muted)]">
                  Automatically move issue to &quot;Done&quot; when the linked PR is merged
                </p>
              </div>
            </div>
            <Toggle
              enabled={automation.autoDoneOnMerge}
              onChange={(value) => handleAutomationChange('autoDoneOnMerge', value)}
            />
          </div>
        </div>
      </div>

      {/* How it works section */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold">How GitHub Integration Works</h3>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4 space-y-4">
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Automatic Linking</h4>
            <p className="text-xs text-[var(--muted)]">
              Issues are automatically linked to PRs and commits when the branch name, PR title, or commit message
              contains the issue identifier (e.g., <code className="bg-[var(--card-hover)] px-1 rounded">ENG-123</code> or <code className="bg-[var(--card-hover)] px-1 rounded">eng-123-feature-name</code>).
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Manual Linking</h4>
            <p className="text-xs text-[var(--muted)]">
              You can also manually link PRs to issues from the issue detail view by providing the PR URL.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Webhook Events (Simulated)</h4>
            <p className="text-xs text-[var(--muted)]">
              In a production environment, GitHub would send webhook events for branch creation, PR events, and commits.
              This UI simulates that functionality for demonstration purposes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Toggle component
interface ToggleProps {
  enabled: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ enabled, onChange }: ToggleProps) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={cn(
        'relative w-10 h-6 rounded-full transition-colors',
        enabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
      )}
    >
      <div
        className={cn(
          'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform',
          enabled ? 'translate-x-5' : 'translate-x-1'
        )}
      />
    </button>
  );
}
