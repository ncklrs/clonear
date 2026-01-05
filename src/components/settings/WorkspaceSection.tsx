'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { IssueLabel, IssueStatus, IssuePriority, STATUS_CONFIG, PRIORITY_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import {
  Tags,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  Settings,
  Hash,
  AlertTriangle,
} from 'lucide-react';

// Preset colors for labels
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

export function WorkspaceSection() {
  const { teams, labels: storeLabels, refreshLabels } = useStore();
  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id || '');
  const [labels, setLabels] = useState<IssueLabel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add label form state
  const [isAddingLabel, setIsAddingLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(PRESET_COLORS[9]);
  const [isCreating, setIsCreating] = useState(false);

  // Edit label state
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [editLabelName, setEditLabelName] = useState('');
  const [editLabelColor, setEditLabelColor] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete confirmation state
  const [deletingLabelId, setDeletingLabelId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch labels
  const fetchLabels = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/labels');
      if (!res.ok) {
        throw new Error('Failed to fetch labels');
      }
      const data = await res.json();
      setLabels(data.map((l: Record<string, unknown>) => ({
        id: l.id as string,
        name: l.name as string,
        color: l.color as string,
      })));
    } catch (err) {
      console.error('Error fetching labels:', err);
      setError('Failed to load labels');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLabels();
  }, [fetchLabels]);

  // Create a new label
  const handleCreateLabel = async () => {
    if (!newLabelName.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLabelName.trim(),
          color: newLabelColor,
          team_id: selectedTeamId || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create label');
      }

      const newLabel = await res.json();
      setLabels((prev) => [...prev, {
        id: newLabel.id,
        name: newLabel.name,
        color: newLabel.color,
      }]);

      // Reset form
      setNewLabelName('');
      setNewLabelColor(PRESET_COLORS[9]);
      setIsAddingLabel(false);

      // Refresh store labels
      if (refreshLabels) {
        refreshLabels();
      }
    } catch (err) {
      console.error('Error creating label:', err);
      setError(err instanceof Error ? err.message : 'Failed to create label');
    } finally {
      setIsCreating(false);
    }
  };

  // Start editing a label
  const startEditLabel = (label: IssueLabel) => {
    setEditingLabelId(label.id);
    setEditLabelName(label.name);
    setEditLabelColor(label.color);
  };

  // Cancel editing
  const cancelEditLabel = () => {
    setEditingLabelId(null);
    setEditLabelName('');
    setEditLabelColor('');
  };

  // Update a label
  const handleUpdateLabel = async () => {
    if (!editingLabelId || !editLabelName.trim()) return;

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/labels/${editingLabelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editLabelName.trim(),
          color: editLabelColor,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update label');
      }

      const updatedLabel = await res.json();
      setLabels((prev) =>
        prev.map((l) =>
          l.id === editingLabelId
            ? { id: updatedLabel.id, name: updatedLabel.name, color: updatedLabel.color }
            : l
        )
      );

      cancelEditLabel();

      // Refresh store labels
      if (refreshLabels) {
        refreshLabels();
      }
    } catch (err) {
      console.error('Error updating label:', err);
      setError(err instanceof Error ? err.message : 'Failed to update label');
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete a label
  const handleDeleteLabel = async (labelId: string) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/labels/${labelId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete label');
      }

      setLabels((prev) => prev.filter((l) => l.id !== labelId));
      setDeletingLabelId(null);

      // Refresh store labels
      if (refreshLabels) {
        refreshLabels();
      }
    } catch (err) {
      console.error('Error deleting label:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete label');
    } finally {
      setIsDeleting(false);
    }
  };

  // Get team info
  const selectedTeam = teams.find((t) => t.id === selectedTeamId);

  return (
    <div className="max-w-3xl space-y-8">
      <h2 className="text-lg font-semibold">Workspace Settings</h2>

      {/* Team selector (if multiple teams) */}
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

      {/* Labels Management */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Tags className="w-4 h-4" />
            Labels
          </h3>
          <button
            onClick={() => setIsAddingLabel(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Label
          </button>
        </div>

        {/* Error display */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-500">
            <AlertTriangle className="w-4 h-4" />
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-auto p-1 hover:bg-red-500/20 rounded"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading labels...
          </div>
        ) : (
          <>
            {/* Add label form */}
            {isAddingLabel && (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4 space-y-4">
                <h4 className="text-sm font-medium">Create New Label</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-[var(--muted)] mb-1">Name</label>
                    <input
                      type="text"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="e.g., Bug, Feature, Enhancement"
                      className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--muted)] mb-1">Color</label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          onClick={() => setNewLabelColor(color)}
                          className={cn(
                            'w-7 h-7 rounded-full border-2 transition-all',
                            newLabelColor === color
                              ? 'border-white scale-110'
                              : 'border-transparent hover:scale-105'
                          )}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--muted)]">Preview:</span>
                    <span
                      className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full text-white"
                      style={{ backgroundColor: newLabelColor }}
                    >
                      {newLabelName || 'Label Name'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setIsAddingLabel(false);
                      setNewLabelName('');
                      setNewLabelColor(PRESET_COLORS[9]);
                    }}
                    className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateLabel}
                    disabled={!newLabelName.trim() || isCreating}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCreating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    Create Label
                  </button>
                </div>
              </div>
            )}

            {/* Labels list */}
            {labels.length > 0 ? (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
                {labels.map((label) => (
                  <div
                    key={label.id}
                    className="flex items-center justify-between p-4 hover:bg-[var(--card-hover)] transition-colors"
                  >
                    {editingLabelId === label.id ? (
                      // Edit mode
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: editLabelColor }}
                          />
                          <input
                            type="text"
                            value={editLabelName}
                            onChange={(e) => setEditLabelName(e.target.value)}
                            className="flex-1 px-2 py-1 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
                            autoFocus
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5 ml-7">
                          {PRESET_COLORS.map((color) => (
                            <button
                              key={color}
                              onClick={() => setEditLabelColor(color)}
                              className={cn(
                                'w-5 h-5 rounded-full border transition-all',
                                editLabelColor === color
                                  ? 'border-white scale-110'
                                  : 'border-transparent hover:scale-105'
                              )}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                        <div className="flex justify-end gap-2 mt-2">
                          <button
                            onClick={cancelEditLabel}
                            className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleUpdateLabel}
                            disabled={!editLabelName.trim() || isUpdating}
                            className="p-1.5 text-[var(--accent)] hover:bg-[var(--accent)]/10 rounded transition-colors disabled:opacity-50"
                          >
                            {isUpdating ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    ) : deletingLabelId === label.id ? (
                      // Delete confirmation
                      <div className="flex-1 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                          <span className="text-sm">Delete this label? It will be removed from all issues.</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setDeletingLabelId(null)}
                            className="px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleDeleteLabel(label.id)}
                            disabled={isDeleting}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-red-500 hover:bg-red-600 text-white rounded transition-colors disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                    ) : (
                      // View mode
                      <>
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: label.color }}
                          />
                          <span className="text-sm font-medium">{label.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEditLabel(label)}
                            className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
                            title="Edit label"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingLabelId(label.id)}
                            className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            title="Delete label"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-8 text-center">
                <Tags className="w-12 h-12 mx-auto text-[var(--muted)] mb-4" />
                <p className="text-sm text-[var(--muted)]">
                  No labels created yet.
                </p>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Labels help you categorize and filter issues.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Issue Identifiers */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Hash className="w-4 h-4" />
          Issue Identifiers
        </h3>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-4">
          {selectedTeam ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--muted)]">Team Prefix</span>
                <span className="text-sm font-medium">{selectedTeam.key}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--muted)]">Example Issue ID</span>
                <span className="text-sm font-mono bg-[var(--background)] px-2 py-0.5 rounded">
                  {selectedTeam.key}-123
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)]">
                Issue identifiers are automatically generated using your team prefix followed by an incrementing number.
              </p>
            </div>
          ) : (
            <p className="text-sm text-[var(--muted)]">Select a team to view identifier settings.</p>
          )}
        </div>
      </div>

      {/* Default Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Settings className="w-4 h-4" />
          Default Settings
        </h3>
        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
          <div className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">Default Status</p>
              <p className="text-xs text-[var(--muted)]">Status for new issues</p>
            </div>
            <select
              defaultValue="backlog"
              className="px-3 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
            >
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">Default Priority</p>
              <p className="text-xs text-[var(--muted)]">Priority for new issues</p>
            </div>
            <select
              defaultValue="none"
              className="px-3 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
            >
              {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">Default Assignee</p>
              <p className="text-xs text-[var(--muted)]">Who to assign new issues to</p>
            </div>
            <select
              defaultValue="unassigned"
              className="px-3 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="unassigned">Unassigned</option>
              <option value="creator">Issue Creator</option>
              <option value="lead">Team Lead</option>
            </select>
          </div>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Note: These settings are informational only in this demo. In a production environment, they would be persisted and applied to new issues.
        </p>
      </div>
    </div>
  );
}
