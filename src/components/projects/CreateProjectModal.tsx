'use client';

import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { X, ChevronDown, Loader2, Folder } from 'lucide-react';

// Preset colors for projects (same as labels/teams)
const PRESET_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#eab308', // yellow
  '#84cc16', // lime
  '#22c55e', // green
  '#14b8a6', // teal
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#d946ef', // fuchsia
  '#ec4899', // pink
  '#6b7280', // gray
];

const PROJECT_STATUSES = [
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PROJECT_HEALTH = [
  { value: 'on_track', label: 'On Track' },
  { value: 'at_risk', label: 'At Risk' },
  { value: 'off_track', label: 'Off Track' },
];

interface User {
  id: string;
  name: string;
  email: string;
}

interface Team {
  id: string;
  name: string;
  key: string;
  color: string;
}

interface Initiative {
  id: string;
  name: string;
  color?: string;
}

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateProjectModal({ isOpen, onClose, onSuccess }: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[9]); // indigo default
  const [status, setStatus] = useState('planned');
  const [health, setHealth] = useState('on_track');
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [leadId, setLeadId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [initiativeId, setInitiativeId] = useState('');

  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);

  // Fetch users, teams, and initiatives on mount
  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  // Focus name input when modal opens
  useEffect(() => {
    if (isOpen && nameRef.current) {
      nameRef.current.focus();
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fetchData = async () => {
    setIsLoadingData(true);
    try {
      const [usersRes, teamsRes, initiativesRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/teams'),
        fetch('/api/initiatives'),
      ]);

      const [usersData, teamsData, initiativesData] = await Promise.all([
        usersRes.ok ? usersRes.json() : [],
        teamsRes.ok ? teamsRes.json() : [],
        initiativesRes.ok ? initiativesRes.json() : [],
      ]);

      setUsers(usersData);
      setTeams(teamsData);
      setInitiatives(initiativesData);

      // Set default team if available
      if (teamsData.length > 0 && !teamId) {
        setTeamId(teamsData[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setColor(PRESET_COLORS[9]);
    setStatus('planned');
    setHealth('on_track');
    setStartDate('');
    setTargetDate('');
    setLeadId('');
    setTeamId(teams[0]?.id || '');
    setInitiativeId('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          color,
          status,
          health,
          start_date: startDate || null,
          target_date: targetDate || null,
          lead_id: leadId || null,
          team_id: teamId || null,
          initiative_id: initiativeId || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create project');
      }

      resetForm();
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error creating project:', err);
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-xl bg-[var(--card)] rounded-lg shadow-2xl border border-[var(--border)] animate-in fade-in slide-in-from-bottom-4 duration-200 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded flex items-center justify-center"
              style={{ backgroundColor: color + '20', color: color }}
            >
              <Folder className="w-3 h-3" />
            </div>
            <span className="text-sm font-medium">New Project</span>
          </div>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-[var(--card-hover)] rounded transition-colors"
          >
            <X className="w-4 h-4 text-[var(--muted)]" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {/* Error */}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-500">
                {error}
              </div>
            )}

            {/* Name (required) */}
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                ref={nameRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project name"
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a description..."
                rows={3}
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] resize-none"
              />
            </div>

            {/* Color */}
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Color</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      'w-7 h-7 rounded-full border-2 transition-all',
                      color === c
                        ? 'border-white scale-110'
                        : 'border-transparent hover:scale-105'
                    )}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>

            {/* Status and Health Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Status */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Status</label>
                <div className="relative">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full appearance-none px-3 py-2 pr-8 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer focus:outline-none focus:border-[var(--accent)]"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                </div>
              </div>

              {/* Health */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Health</label>
                <div className="relative">
                  <select
                    value={health}
                    onChange={(e) => setHealth(e.target.value)}
                    className="w-full appearance-none px-3 py-2 pr-8 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer focus:outline-none focus:border-[var(--accent)]"
                  >
                    {PROJECT_HEALTH.map((h) => (
                      <option key={h.value} value={h.value}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Dates Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Start Date */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Target Date */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Target Date</label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {/* Lead and Team Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Lead */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Lead</label>
                <div className="relative">
                  <select
                    value={leadId}
                    onChange={(e) => setLeadId(e.target.value)}
                    disabled={isLoadingData}
                    className="w-full appearance-none px-3 py-2 pr-8 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
                  >
                    <option value="">No lead</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                </div>
              </div>

              {/* Team */}
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Team</label>
                <div className="relative">
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    disabled={isLoadingData}
                    className="w-full appearance-none px-3 py-2 pr-8 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
                  >
                    <option value="">No team</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Initiative */}
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Initiative (optional)</label>
              <div className="relative">
                <select
                  value={initiativeId}
                  onChange={(e) => setInitiativeId(e.target.value)}
                  disabled={isLoadingData}
                  className="w-full appearance-none px-3 py-2 pr-8 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
                >
                  <option value="">No initiative</option>
                  {initiatives.map((initiative) => (
                    <option key={initiative.id} value={initiative.id}>
                      {initiative.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--border)] bg-[var(--background)]/50 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isLoading}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded transition-colors',
                name.trim() && !isLoading
                  ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                  : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
              )}
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
