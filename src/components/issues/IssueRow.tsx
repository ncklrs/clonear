'use client';

import { Issue } from '@/types';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { formatDistanceToNow } from 'date-fns';
import { Calendar, Tag } from 'lucide-react';

interface IssueRowProps {
  issue: Issue;
}

export function IssueRow({ issue }: IssueRowProps) {
  const { selectedIssueId, setSelectedIssue, getUserById, getProjectById, getLabelById } = useStore();
  const isSelected = selectedIssueId === issue.id;
  const assignee = issue.assigneeId ? getUserById(issue.assigneeId) : null;
  const project = issue.projectId ? getProjectById(issue.projectId) : null;

  return (
    <div
      onClick={() => setSelectedIssue(issue.id)}
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors group',
        isSelected
          ? 'bg-[var(--accent)]/10 border-l-2 border-l-[var(--accent)]'
          : 'hover:bg-[var(--card-hover)] border-l-2 border-l-transparent'
      )}
    >
      {/* Priority */}
      <PriorityIcon priority={issue.priority} className="flex-shrink-0" />

      {/* Identifier */}
      <span className="text-xs text-[var(--muted)] font-mono w-16 flex-shrink-0">
        {issue.identifier}
      </span>

      {/* Status */}
      <StatusIcon status={issue.status} className="flex-shrink-0" />

      {/* Title & Labels */}
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <span className={cn(
          'text-sm truncate',
          issue.status === 'done' && 'line-through text-[var(--muted)]'
        )}>
          {issue.title}
        </span>

        {/* Labels */}
        {issue.labels.length > 0 && (
          <div className="flex items-center gap-1 flex-shrink-0">
            {issue.labels.slice(0, 2).map((labelId) => {
              const label = getLabelById(labelId);
              if (!label) return null;
              return (
                <span
                  key={label.id}
                  className="text-xs px-1.5 py-0.5 rounded"
                  style={{
                    backgroundColor: `${label.color}20`,
                    color: label.color
                  }}
                >
                  {label.name}
                </span>
              );
            })}
            {issue.labels.length > 2 && (
              <span className="text-xs text-[var(--muted)]">
                +{issue.labels.length - 2}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Project */}
      {project && (
        <span
          className="text-xs px-1.5 py-0.5 rounded bg-[var(--background)] hidden sm:block"
          style={{ color: project.color }}
        >
          {project.name}
        </span>
      )}

      {/* Due Date */}
      {issue.dueDate && (
        <div className="flex items-center gap-1 text-xs text-[var(--muted)] hidden md:flex">
          <Calendar className="w-3 h-3" />
          {formatDistanceToNow(issue.dueDate, { addSuffix: true })}
        </div>
      )}

      {/* Updated */}
      <span className="text-xs text-[var(--muted)] w-20 text-right hidden lg:block">
        {formatDistanceToNow(issue.updatedAt, { addSuffix: true })}
      </span>

      {/* Assignee */}
      <div className="w-6 flex-shrink-0">
        {assignee ? (
          <Avatar name={assignee.name} size="sm" />
        ) : (
          <div className="w-5 h-5 rounded-full border border-dashed border-[var(--border)] opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
      </div>
    </div>
  );
}
