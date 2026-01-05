'use client';

import { Ask, ASK_STATUS_CONFIG, ASK_SOURCE_CONFIG, PRIORITY_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import {
  Clock,
  CheckCircle,
  XCircle,
  AlarmClock,
  Mail,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { PriorityIcon } from '@/components/common/PriorityIcon';

interface AskCardProps {
  ask: Ask;
  isSelected?: boolean;
  onClick?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
  onSnooze?: () => void;
}

// Slack icon component
function SlackIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" />
    </svg>
  );
}

function SourceIcon({ source, className }: { source: string; className?: string }) {
  switch (source) {
    case 'slack':
      return <SlackIcon className={className} />;
    case 'email':
      return <Mail className={className} />;
    case 'form':
    default:
      return <FileText className={className} />;
  }
}

function StatusIcon({ status, className }: { status: string; className?: string }) {
  switch (status) {
    case 'pending':
      return <Clock className={className} />;
    case 'accepted':
      return <CheckCircle className={className} />;
    case 'declined':
      return <XCircle className={className} />;
    case 'snoozed':
      return <AlarmClock className={className} />;
    default:
      return <Clock className={className} />;
  }
}

export function AskCard({
  ask,
  isSelected,
  onClick,
  onAccept,
  onDecline,
  onSnooze,
}: AskCardProps) {
  const statusConfig = ASK_STATUS_CONFIG[ask.status];
  const sourceConfig = ASK_SOURCE_CONFIG[ask.source];

  return (
    <div
      onClick={onClick}
      className={cn(
        'group flex flex-col gap-2 p-3 rounded-lg border transition-all cursor-pointer',
        isSelected
          ? 'bg-[var(--accent)]/10 border-[var(--accent)]'
          : 'bg-[var(--card)] border-[var(--border)] hover:border-[var(--muted)]'
      )}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Source Badge */}
          <span
            className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium"
            style={{
              backgroundColor: `${sourceConfig.color}20`,
              color: sourceConfig.color,
            }}
          >
            <SourceIcon source={ask.source} className="w-3 h-3" />
            {sourceConfig.label}
          </span>

          {/* Status Badge */}
          <span
            className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium"
            style={{
              backgroundColor: `${statusConfig.color}20`,
              color: statusConfig.color,
            }}
          >
            <StatusIcon status={ask.status} className="w-3 h-3" />
            {statusConfig.label}
          </span>
        </div>

        {/* Time */}
        <span className="text-[10px] text-[var(--muted)] flex-shrink-0">
          {formatDistanceToNow(ask.createdAt, { addSuffix: true })}
        </span>
      </div>

      {/* Title */}
      <h3 className="text-sm font-medium truncate">{ask.title}</h3>

      {/* Description Preview */}
      {ask.description && (
        <p className="text-xs text-[var(--muted)] line-clamp-2">{ask.description}</p>
      )}

      {/* Footer Row */}
      <div className="flex items-center justify-between gap-2">
        {/* Requester */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-5 h-5 rounded-full bg-[var(--accent)] flex items-center justify-center text-[10px] text-white font-medium flex-shrink-0">
            {ask.requesterName[0]?.toUpperCase() || '?'}
          </div>
          <span className="text-xs text-[var(--muted)] truncate">{ask.requesterName}</span>
        </div>

        {/* Priority & Actions */}
        <div className="flex items-center gap-2">
          <PriorityIcon priority={ask.priority} className="w-3 h-3" />

          {/* Quick Actions (visible on hover when pending) */}
          {ask.status === 'pending' && (
            <div className="hidden group-hover:flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAccept?.();
                }}
                className="p-1 rounded text-green-500 hover:bg-green-500/10 transition-colors"
                title="Accept (A)"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDecline?.();
                }}
                className="p-1 rounded text-red-500 hover:bg-red-500/10 transition-colors"
                title="Decline (D)"
              >
                <XCircle className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSnooze?.();
                }}
                className="p-1 rounded text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"
                title="Snooze (S)"
              >
                <AlarmClock className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
