'use client';

import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { IssueStatus, IssuePriority, STATUS_CONFIG, PRIORITY_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { X, ChevronDown, User, FolderKanban, Tag } from 'lucide-react';

export function CreateIssueModal() {
  const {
    isCreateModalOpen,
    closeCreateModal,
    createIssue,
    teams,
    users,
    projects,
    labels,
  } = useStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<IssueStatus>('todo');
  const [priority, setPriority] = useState<IssuePriority>('none');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('');
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);

  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreateModalOpen && titleRef.current) {
      titleRef.current.focus();
    }
  }, [isCreateModalOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCreateModalOpen) {
        closeCreateModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isCreateModalOpen, closeCreateModal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    createIssue({
      title: title.trim(),
      description: description.trim() || undefined,
      status,
      priority,
      assigneeId: assigneeId || undefined,
      projectId: projectId || undefined,
      teamId: teams[0].id,
      labels: selectedLabels,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setStatus('todo');
    setPriority('none');
    setAssigneeId('');
    setProjectId('');
    setSelectedLabels([]);
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabels((prev) =>
      prev.includes(labelId)
        ? prev.filter((id) => id !== labelId)
        : [...prev, labelId]
    );
  };

  if (!isCreateModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closeCreateModal}
      />

      {/* Modal */}
      <div className="relative w-full max-w-xl bg-[var(--card)] rounded-lg shadow-2xl border border-[var(--border)] animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded flex items-center justify-center text-[10px] font-semibold text-white"
              style={{ backgroundColor: teams[0].color }}
            >
              {teams[0].key[0]}
            </div>
            <span className="text-sm font-medium">New Issue</span>
          </div>
          <button
            onClick={closeCreateModal}
            className="p-1 hover:bg-[var(--card-hover)] rounded transition-colors"
          >
            <X className="w-4 h-4 text-[var(--muted)]" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="p-4 space-y-4">
            {/* Title */}
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              className="w-full text-lg font-medium bg-transparent border-none focus:outline-none placeholder:text-[var(--muted)]"
            />

            {/* Description */}
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description..."
              rows={3}
              className="w-full text-sm text-[var(--foreground)] bg-transparent border-none focus:outline-none resize-none placeholder:text-[var(--muted)]"
            />

            {/* Properties Row */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Status */}
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as IssueStatus)}
                  className="appearance-none pl-7 pr-6 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer hover:border-[var(--muted)] transition-colors"
                >
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.label}
                    </option>
                  ))}
                </select>
                <div className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none">
                  <StatusIcon status={status} />
                </div>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--muted)] pointer-events-none" />
              </div>

              {/* Priority */}
              <div className="relative">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IssuePriority)}
                  className="appearance-none pl-7 pr-6 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer hover:border-[var(--muted)] transition-colors"
                >
                  {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.label}
                    </option>
                  ))}
                </select>
                <div className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none">
                  <PriorityIcon priority={priority} />
                </div>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--muted)] pointer-events-none" />
              </div>

              {/* Assignee */}
              <div className="relative">
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="appearance-none pl-7 pr-6 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer hover:border-[var(--muted)] transition-colors"
                >
                  <option value="">Unassigned</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
                <User className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--muted)] pointer-events-none" />
              </div>

              {/* Project */}
              <div className="relative">
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="appearance-none pl-7 pr-6 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer hover:border-[var(--muted)] transition-colors"
                >
                  <option value="">No project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                <FolderKanban className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)] pointer-events-none" />
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--muted)] pointer-events-none" />
              </div>
            </div>

            {/* Labels */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="w-4 h-4 text-[var(--muted)]" />
              {labels.map((label) => (
                <button
                  key={label.id}
                  type="button"
                  onClick={() => toggleLabel(label.id)}
                  className={cn(
                    'text-xs px-2 py-1 rounded transition-colors',
                    selectedLabels.includes(label.id)
                      ? 'ring-2 ring-offset-1 ring-offset-[var(--card)]'
                      : 'opacity-60 hover:opacity-100'
                  )}
                  style={{
                    backgroundColor: `${label.color}20`,
                    color: label.color,
                    ...(selectedLabels.includes(label.id) && { ringColor: label.color }),
                  }}
                >
                  {label.name}
                </button>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border)] bg-[var(--background)]/50">
            <div className="text-xs text-[var(--muted)]">
              Press <kbd className="kbd">⌘</kbd> + <kbd className="kbd">Enter</kbd> to create
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeCreateModal}
                className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim()}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium rounded transition-colors',
                  title.trim()
                    ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                    : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
                )}
              >
                Create Issue
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
