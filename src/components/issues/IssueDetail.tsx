'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { IssueStatus, IssuePriority, STATUS_CONFIG, PRIORITY_CONFIG, IssueRelation, IssueRelationType, RELATION_TYPE_CONFIG, GitHubPullRequest, GitHubCommit, GitHubRepo, GITHUB_PR_STATE_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { CommentsSection } from './CommentsSection';
import { ActivityFeed } from './ActivityFeed';
import { format } from 'date-fns';
import {
  X,
  ChevronDown,
  User,
  Calendar,
  Tag,
  FolderKanban,
  Link2,
  MoreHorizontal,
  Copy,
  Trash2,
  ExternalLink,
  Plus,
  Octagon,
  Link as LinkIcon,
  Github,
  GitPullRequest,
  GitCommit,
} from 'lucide-react';

export function IssueDetail() {
  const {
    selectedIssueId,
    setSelectedIssue,
    getIssueById,
    getUserById,
    getProjectById,
    getLabelById,
    updateIssue,
    deleteIssue,
    users,
    projects,
    labels,
    issues,
  } = useStore();

  const [relations, setRelations] = useState<IssueRelation[]>([]);
  const [isAddingRelation, setIsAddingRelation] = useState(false);
  const [newRelationType, setNewRelationType] = useState<IssueRelationType>('blocks');
  const [newRelatedIssueId, setNewRelatedIssueId] = useState('');
  const [isLoadingRelations, setIsLoadingRelations] = useState(false);

  // GitHub integration state
  const [pullRequests, setPullRequests] = useState<GitHubPullRequest[]>([]);
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [isLoadingGitHub, setIsLoadingGitHub] = useState(false);
  const [isAddingPR, setIsAddingPR] = useState(false);
  const [newPRUrl, setNewPRUrl] = useState('');
  const [selectedRepoId, setSelectedRepoId] = useState('');

  const issue = selectedIssueId ? getIssueById(selectedIssueId) : null;

  const fetchRelations = useCallback(async () => {
    if (!selectedIssueId) return;
    setIsLoadingRelations(true);
    try {
      const response = await fetch(`/api/issues/${selectedIssueId}/relations`);
      if (response.ok) {
        const data = await response.json();
        setRelations(data);
      }
    } catch (error) {
      console.error('Failed to fetch relations:', error);
    } finally {
      setIsLoadingRelations(false);
    }
  }, [selectedIssueId]);

  useEffect(() => {
    fetchRelations();
  }, [fetchRelations]);

  // Fetch GitHub PRs and commits
  const fetchGitHubData = useCallback(async () => {
    if (!selectedIssueId || !issue) return;
    setIsLoadingGitHub(true);
    try {
      const [prsRes, commitsRes, reposRes] = await Promise.all([
        fetch(`/api/github/issues/${selectedIssueId}/prs`),
        fetch(`/api/github/issues/${selectedIssueId}/commits`),
        fetch(`/api/github/repos?teamId=${issue.teamId}`),
      ]);

      if (prsRes.ok) {
        const prsData = await prsRes.json();
        setPullRequests(prsData);
      }
      if (commitsRes.ok) {
        const commitsData = await commitsRes.json();
        setCommits(commitsData);
      }
      if (reposRes.ok) {
        const reposData = await reposRes.json();
        setRepos(reposData);
      }
    } catch (error) {
      console.error('Failed to fetch GitHub data:', error);
    } finally {
      setIsLoadingGitHub(false);
    }
  }, [selectedIssueId, issue]);

  useEffect(() => {
    fetchGitHubData();
  }, [fetchGitHubData]);

  const handleAddRelation = async () => {
    if (!selectedIssueId || !newRelatedIssueId) return;

    try {
      const response = await fetch(`/api/issues/${selectedIssueId}/relations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          relatedIssueId: newRelatedIssueId,
          type: newRelationType,
        }),
      });

      if (response.ok) {
        const newRelation = await response.json();
        setRelations(prev => [...prev, newRelation]);
        setIsAddingRelation(false);
        setNewRelatedIssueId('');
      }
    } catch (error) {
      console.error('Failed to add relation:', error);
    }
  };

  const handleRemoveRelation = async (relationId: string) => {
    if (!selectedIssueId) return;

    try {
      const response = await fetch(
        `/api/issues/${selectedIssueId}/relations?relationId=${relationId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setRelations(prev => prev.filter(r => r.id !== relationId));
      }
    } catch (error) {
      console.error('Failed to remove relation:', error);
    }
  };

  // GitHub PR handling
  const handleLinkPR = async () => {
    if (!selectedIssueId || !newPRUrl || !selectedRepoId) return;

    // Parse PR number from URL (e.g., https://github.com/owner/repo/pull/123)
    const prMatch = newPRUrl.match(/\/pull\/(\d+)/);
    if (!prMatch) {
      alert('Invalid PR URL. Expected format: https://github.com/owner/repo/pull/123');
      return;
    }

    const prNumber = parseInt(prMatch[1], 10);

    try {
      const response = await fetch(`/api/github/issues/${selectedIssueId}/prs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoId: selectedRepoId,
          prNumber,
          title: `PR #${prNumber}`, // Simulated title
          state: 'open',
          url: newPRUrl,
        }),
      });

      if (response.ok) {
        const newPR = await response.json();
        setPullRequests(prev => [...prev, newPR]);
        setIsAddingPR(false);
        setNewPRUrl('');
        setSelectedRepoId('');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to link PR');
      }
    } catch (error) {
      console.error('Failed to link PR:', error);
    }
  };

  const handleUnlinkPR = async (prId: string) => {
    if (!selectedIssueId) return;

    try {
      const response = await fetch(
        `/api/github/issues/${selectedIssueId}/prs?prId=${prId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setPullRequests(prev => prev.filter(pr => pr.id !== prId));
      }
    } catch (error) {
      console.error('Failed to unlink PR:', error);
    }
  };

  // Get issues that can be related (exclude current issue)
  const availableIssues = issues.filter(i => i.id !== selectedIssueId);

  if (!issue) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--muted)] bg-[var(--card)]">
        <p className="text-sm">Select an issue to view details</p>
      </div>
    );
  }

  const assignee = issue.assigneeId ? getUserById(issue.assigneeId) : null;
  const project = issue.projectId ? getProjectById(issue.projectId) : null;

  const handleStatusChange = (status: IssueStatus) => {
    updateIssue(issue.id, { status });
  };

  const handlePriorityChange = (priority: IssuePriority) => {
    updateIssue(issue.id, { priority });
  };

  const handleAssigneeChange = (assigneeId: string | undefined) => {
    updateIssue(issue.id, { assigneeId });
  };

  const handleProjectChange = (projectId: string | undefined) => {
    updateIssue(issue.id, { projectId });
  };

  const handleDelete = () => {
    deleteIssue(issue.id);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--card)] border-l border-[var(--border)]">
      {/* Header */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <span className="font-mono">{issue.identifier}</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1.5 hover:bg-[var(--card-hover)] rounded transition-colors">
            <Copy className="w-4 h-4 text-[var(--muted)]" />
          </button>
          <button className="p-1.5 hover:bg-[var(--card-hover)] rounded transition-colors">
            <ExternalLink className="w-4 h-4 text-[var(--muted)]" />
          </button>
          <button className="p-1.5 hover:bg-[var(--card-hover)] rounded transition-colors">
            <MoreHorizontal className="w-4 h-4 text-[var(--muted)]" />
          </button>
          <button
            onClick={() => setSelectedIssue(null)}
            className="p-1.5 hover:bg-[var(--card-hover)] rounded transition-colors"
          >
            <X className="w-4 h-4 text-[var(--muted)]" />
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          {/* Title */}
          <div>
            <input
              type="text"
              value={issue.title}
              onChange={(e) => updateIssue(issue.id, { title: e.target.value })}
              className="w-full text-lg font-medium bg-transparent border-none focus:outline-none focus:ring-0"
            />
          </div>

          {/* Description */}
          <div>
            <textarea
              value={issue.description || ''}
              onChange={(e) => updateIssue(issue.id, { description: e.target.value })}
              placeholder="Add a description..."
              className="w-full h-24 text-sm text-[var(--muted)] bg-transparent border-none focus:outline-none resize-none placeholder:text-[var(--muted)]"
            />
          </div>

          {/* Properties */}
          <div className="space-y-3">
            {/* Status */}
            <PropertyRow label="Status" icon={() => <StatusIcon status={issue.status} />}>
              <select
                value={issue.status}
                onChange={(e) => handleStatusChange(e.target.value as IssueStatus)}
                className="text-sm bg-transparent border-none focus:outline-none cursor-pointer"
              >
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                ))}
              </select>
            </PropertyRow>

            {/* Priority */}
            <PropertyRow label="Priority" icon={() => <PriorityIcon priority={issue.priority} />}>
              <select
                value={issue.priority}
                onChange={(e) => handlePriorityChange(e.target.value as IssuePriority)}
                className="text-sm bg-transparent border-none focus:outline-none cursor-pointer"
              >
                {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                ))}
              </select>
            </PropertyRow>

            {/* Assignee */}
            <PropertyRow label="Assignee" icon={User}>
              <select
                value={issue.assigneeId || ''}
                onChange={(e) => handleAssigneeChange(e.target.value || undefined)}
                className="text-sm bg-transparent border-none focus:outline-none cursor-pointer"
              >
                <option value="">Unassigned</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </PropertyRow>

            {/* Project */}
            <PropertyRow label="Project" icon={FolderKanban}>
              <select
                value={issue.projectId || ''}
                onChange={(e) => handleProjectChange(e.target.value || undefined)}
                className="text-sm bg-transparent border-none focus:outline-none cursor-pointer"
              >
                <option value="">No project</option>
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </PropertyRow>

            {/* Labels */}
            <PropertyRow label="Labels" icon={Tag}>
              <div className="flex items-center gap-1 flex-wrap">
                {issue.labels.length > 0 ? (
                  issue.labels.map((labelId) => {
                    const label = getLabelById(labelId);
                    if (!label) return null;
                    return (
                      <span
                        key={label.id}
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: `${label.color}20`,
                          color: label.color,
                        }}
                      >
                        {label.name}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-sm text-[var(--muted)]">None</span>
                )}
              </div>
            </PropertyRow>

            {/* Created */}
            <PropertyRow label="Created" icon={Calendar}>
              <span className="text-sm text-[var(--muted)]">
                {format(issue.createdAt, 'MMM d, yyyy')}
              </span>
            </PropertyRow>

            {/* Updated */}
            <PropertyRow label="Updated" icon={Calendar}>
              <span className="text-sm text-[var(--muted)]">
                {format(issue.updatedAt, 'MMM d, yyyy')}
              </span>
            </PropertyRow>
          </div>

          {/* Related Issues Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <LinkIcon className="w-4 h-4 text-[var(--muted)]" />
                Related Issues
              </h3>
              <button
                onClick={() => setIsAddingRelation(true)}
                className="p-1 hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                <Plus className="w-4 h-4 text-[var(--muted)]" />
              </button>
            </div>

            {/* Add Relation Form */}
            {isAddingRelation && (
              <div className="p-3 border border-[var(--border)] rounded-lg space-y-3 bg-[var(--card-hover)]">
                <div className="flex gap-2">
                  <select
                    value={newRelationType}
                    onChange={(e) => setNewRelationType(e.target.value as IssueRelationType)}
                    className="text-sm bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  >
                    {Object.entries(RELATION_TYPE_CONFIG).map(([key, config]) => (
                      <option key={key} value={key}>
                        {config.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newRelatedIssueId}
                    onChange={(e) => setNewRelatedIssueId(e.target.value)}
                    className="flex-1 text-sm bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  >
                    <option value="">Select an issue...</option>
                    {availableIssues.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.identifier} - {i.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setIsAddingRelation(false);
                      setNewRelatedIssueId('');
                    }}
                    className="text-sm px-3 py-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddRelation}
                    disabled={!newRelatedIssueId}
                    className="text-sm px-3 py-1.5 bg-[var(--primary)] text-white rounded hover:bg-[var(--primary)]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Add Relation
                  </button>
                </div>
              </div>
            )}

            {/* Relations List */}
            {isLoadingRelations ? (
              <p className="text-sm text-[var(--muted)]">Loading relations...</p>
            ) : relations.length > 0 ? (
              <div className="space-y-2">
                {relations.map((relation) => (
                  <div
                    key={relation.id}
                    className="flex items-center justify-between p-2 border border-[var(--border)] rounded-lg hover:bg-[var(--card-hover)] transition-colors group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-xs px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: `${RELATION_TYPE_CONFIG[relation.type].color}20`,
                          color: RELATION_TYPE_CONFIG[relation.type].color,
                        }}
                      >
                        {RELATION_TYPE_CONFIG[relation.type].label}
                      </span>
                      <span className="text-sm font-mono text-[var(--muted)] shrink-0">
                        {relation.relatedIssue?.identifier}
                      </span>
                      <span className="text-sm truncate">
                        {relation.relatedIssue?.title}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveRelation(relation.id)}
                      className="p-1 text-[var(--muted)] hover:text-[var(--error)] opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">No related issues</p>
            )}
          </div>

          {/* GitHub Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Github className="w-4 h-4 text-[var(--muted)]" />
                GitHub
              </h3>
              {repos.length > 0 && (
                <button
                  onClick={() => setIsAddingPR(true)}
                  className="p-1 hover:bg-[var(--card-hover)] rounded transition-colors"
                  title="Link PR"
                >
                  <Plus className="w-4 h-4 text-[var(--muted)]" />
                </button>
              )}
            </div>

            {/* Add PR Form */}
            {isAddingPR && repos.length > 0 && (
              <div className="p-3 border border-[var(--border)] rounded-lg space-y-3 bg-[var(--card-hover)]">
                <div className="space-y-2">
                  <select
                    value={selectedRepoId}
                    onChange={(e) => setSelectedRepoId(e.target.value)}
                    className="w-full text-sm bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  >
                    <option value="">Select repository...</option>
                    {repos.map((repo) => (
                      <option key={repo.id} value={repo.id}>
                        {repo.repoOwner}/{repo.repoName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newPRUrl}
                    onChange={(e) => setNewPRUrl(e.target.value)}
                    placeholder="https://github.com/owner/repo/pull/123"
                    className="w-full text-sm bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setIsAddingPR(false);
                      setNewPRUrl('');
                      setSelectedRepoId('');
                    }}
                    className="text-sm px-3 py-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleLinkPR}
                    disabled={!newPRUrl || !selectedRepoId}
                    className="text-sm px-3 py-1.5 bg-[var(--primary)] text-white rounded hover:bg-[var(--primary)]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Link PR
                  </button>
                </div>
              </div>
            )}

            {isLoadingGitHub ? (
              <p className="text-sm text-[var(--muted)]">Loading GitHub data...</p>
            ) : repos.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                No GitHub repositories connected. Connect a repository in Settings.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Pull Requests */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)] uppercase tracking-wider">
                    <GitPullRequest className="w-3 h-3" />
                    Pull Requests
                  </div>
                  {pullRequests.length > 0 ? (
                    <div className="space-y-2">
                      {pullRequests.map((pr) => (
                        <div
                          key={pr.id}
                          className="flex items-center justify-between p-2 border border-[var(--border)] rounded-lg hover:bg-[var(--card-hover)] transition-colors group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="text-xs px-1.5 py-0.5 rounded shrink-0"
                              style={{
                                backgroundColor: GITHUB_PR_STATE_CONFIG[pr.state].bgColor,
                                color: GITHUB_PR_STATE_CONFIG[pr.state].color,
                              }}
                            >
                              {GITHUB_PR_STATE_CONFIG[pr.state].label}
                            </span>
                            <span className="text-sm font-mono text-[var(--muted)] shrink-0">
                              #{pr.prNumber}
                            </span>
                            <a
                              href={pr.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm truncate hover:text-[var(--primary)] hover:underline"
                            >
                              {pr.title}
                            </a>
                          </div>
                          <div className="flex items-center gap-1">
                            <a
                              href={pr.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              onClick={() => handleUnlinkPR(pr.id)}
                              className="p-1 text-[var(--muted)] hover:text-[var(--error)] opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">No linked pull requests</p>
                  )}
                </div>

                {/* Commits */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)] uppercase tracking-wider">
                    <GitCommit className="w-3 h-3" />
                    Commits
                  </div>
                  {commits.length > 0 ? (
                    <div className="space-y-2">
                      {commits.map((commit) => (
                        <div
                          key={commit.id}
                          className="flex items-center justify-between p-2 border border-[var(--border)] rounded-lg hover:bg-[var(--card-hover)] transition-colors group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <code className="text-xs font-mono text-[var(--muted)] bg-[var(--card-hover)] px-1.5 py-0.5 rounded shrink-0">
                              {commit.sha.substring(0, 7)}
                            </code>
                            <a
                              href={commit.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm truncate hover:text-[var(--primary)] hover:underline"
                            >
                              {commit.message.split('\n')[0]}
                            </a>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {commit.author && (
                              <span className="text-xs text-[var(--muted)]">{commit.author}</span>
                            )}
                            <a
                              href={commit.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">No linked commits</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Activity Feed */}
          <ActivityFeed issueId={issue.id} />

          {/* Comments Section */}
          <CommentsSection issueId={issue.id} />
        </div>
      </div>

      {/* Footer */}
      <footer className="p-4 border-t border-[var(--border)]">
        <button
          onClick={handleDelete}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--error)] hover:bg-[var(--error)]/10 rounded transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Delete issue
        </button>
      </footer>
    </div>
  );
}

interface PropertyRowProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

function PropertyRow({ label, icon: Icon, children }: PropertyRowProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 w-28 text-sm text-[var(--muted)]">
        <Icon className="w-4 h-4" />
        {label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}
