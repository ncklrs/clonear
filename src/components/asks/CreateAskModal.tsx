'use client';

import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { AskSource, IssuePriority, PRIORITY_CONFIG, ASK_SOURCE_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { X, ChevronDown, User, Mail, FileText } from 'lucide-react';

// Slack icon component
function SlackIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" />
    </svg>
  );
}

function SourceIcon({ source, className, style }: { source: AskSource; className?: string; style?: React.CSSProperties }) {
  switch (source) {
    case 'slack':
      return <SlackIcon className={className} style={style} />;
    case 'email':
      return <Mail className={className} style={style} />;
    case 'form':
    default:
      return <FileText className={className} style={style} />;
  }
}

export function CreateAskModal() {
  const { isCreateAskModalOpen, closeCreateAskModal, createAsk, teams } = useStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [source, setSource] = useState<AskSource>('form');
  const [priority, setPriority] = useState<IssuePriority>('none');

  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreateAskModalOpen && titleRef.current) {
      titleRef.current.focus();
    }
  }, [isCreateAskModalOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCreateAskModalOpen) {
        closeCreateAskModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isCreateAskModalOpen, closeCreateAskModal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !requesterName.trim()) return;

    createAsk({
      title: title.trim(),
      description: description.trim() || undefined,
      source,
      requesterName: requesterName.trim(),
      requesterEmail: requesterEmail.trim() || undefined,
      priority,
      status: 'pending',
      teamId: teams[0]?.id || 'team-1',
    });

    // Reset form
    setTitle('');
    setDescription('');
    setRequesterName('');
    setRequesterEmail('');
    setSource('form');
    setPriority('none');
  };

  if (!isCreateAskModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closeCreateAskModal}
      />

      {/* Modal */}
      <div className="relative w-full max-w-xl bg-[var(--card)] rounded-lg shadow-2xl border border-[var(--border)] animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <span className="text-sm font-medium">New Ask</span>
          <button
            onClick={closeCreateAskModal}
            className="p-1 hover:bg-[var(--card-hover)] rounded transition-colors"
          >
            <X className="w-4 h-4 text-[var(--muted)]" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="p-4 space-y-4">
            {/* Title */}
            <div>
              <label className="text-xs text-[var(--muted)] block mb-1">Title *</label>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What is the request?"
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] placeholder:text-[var(--muted)]"
              />
            </div>

            {/* Description */}
            <div>
              <label className="text-xs text-[var(--muted)] block mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add more details..."
                rows={3}
                className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] resize-none placeholder:text-[var(--muted)]"
              />
            </div>

            {/* Requester Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[var(--muted)] block mb-1">Requester Name *</label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] placeholder:text-[var(--muted)]"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--muted)] block mb-1">Requester Email</label>
                <input
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full px-3 py-2 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] placeholder:text-[var(--muted)]"
                />
              </div>
            </div>

            {/* Properties Row */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Source */}
              <div className="relative">
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as AskSource)}
                  className="appearance-none pl-7 pr-6 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded cursor-pointer hover:border-[var(--muted)] transition-colors"
                >
                  {(Object.keys(ASK_SOURCE_CONFIG) as AskSource[]).map((key) => (
                    <option key={key} value={key}>
                      {ASK_SOURCE_CONFIG[key].label}
                    </option>
                  ))}
                </select>
                <div className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none">
                  <SourceIcon source={source} className="w-4 h-4" style={{ color: ASK_SOURCE_CONFIG[source].color }} />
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
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border)] bg-[var(--background)]/50">
            <div className="text-xs text-[var(--muted)]">
              Press <kbd className="kbd">Escape</kbd> to cancel
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeCreateAskModal}
                className="px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim() || !requesterName.trim()}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium rounded transition-colors',
                  title.trim() && requesterName.trim()
                    ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                    : 'bg-[var(--border)] text-[var(--muted)] cursor-not-allowed'
                )}
              >
                Create Ask
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
