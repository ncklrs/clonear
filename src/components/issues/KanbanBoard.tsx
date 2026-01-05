'use client';

import { useStore } from '@/store';
import { Issue, IssueStatus, STATUS_CONFIG } from '@/types';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

const statusOrder: IssueStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

export function KanbanBoard() {
  const { getFilteredIssues, setSelectedIssue, selectedIssueId, getUserById, updateIssue } = useStore();
  const issues = getFilteredIssues();

  const issuesByStatus = statusOrder.reduce((acc, status) => {
    acc[status] = issues.filter(issue => issue.status === status);
    return acc;
  }, {} as Record<IssueStatus, Issue[]>);

  const handleDragStart = (e: React.DragEvent, issue: Issue) => {
    e.dataTransfer.setData('issueId', issue.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, status: IssueStatus) => {
    e.preventDefault();
    const issueId = e.dataTransfer.getData('issueId');
    if (issueId) {
      updateIssue(issueId, { status });
    }
  };

  return (
    <div className="flex h-full overflow-x-auto p-4 gap-4">
      {statusOrder.map(status => {
        const config = STATUS_CONFIG[status];
        const columnIssues = issuesByStatus[status];

        return (
          <div
            key={status}
            className="flex flex-col min-w-[280px] w-[280px] bg-[var(--background)] rounded-lg"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, status)}
          >
            {/* Column Header */}
            <div className="flex items-center gap-2 p-3 border-b border-[var(--border)]">
              <StatusIcon status={status} />
              <span className="text-sm font-medium">{config.label}</span>
              <span className="text-xs text-[var(--muted)] bg-[var(--card)] px-1.5 py-0.5 rounded">
                {columnIssues.length}
              </span>
            </div>

            {/* Issue Cards */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {columnIssues.map(issue => (
                <KanbanCard
                  key={issue.id}
                  issue={issue}
                  isSelected={selectedIssueId === issue.id}
                  onClick={() => setSelectedIssue(issue.id)}
                  onDragStart={(e) => handleDragStart(e, issue)}
                />
              ))}

              {columnIssues.length === 0 && (
                <div className="flex items-center justify-center h-20 text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-lg">
                  No issues
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface KanbanCardProps {
  issue: Issue;
  isSelected: boolean;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

function KanbanCard({ issue, isSelected, onClick, onDragStart }: KanbanCardProps) {
  const { getUserById, getLabelById } = useStore();
  const assignee = issue.assigneeId ? getUserById(issue.assigneeId) : null;

  return (
    <div
      draggable
      onClick={onClick}
      onDragStart={onDragStart}
      className={cn(
        'p-3 bg-[var(--card)] border rounded-lg cursor-pointer transition-all hover:border-[var(--muted)]',
        isSelected ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border)]'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-[var(--muted)] font-mono">{issue.identifier}</span>
        <PriorityIcon priority={issue.priority} className="w-3 h-3" />
      </div>

      {/* Title */}
      <p className={cn(
        'text-sm mb-2 line-clamp-2',
        issue.status === 'done' && 'line-through text-[var(--muted)]'
      )}>
        {issue.title}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        {/* Labels */}
        <div className="flex items-center gap-1 flex-1 min-w-0">
          {issue.labels.slice(0, 2).map(labelId => {
            const label = getLabelById(labelId);
            if (!label) return null;
            return (
              <span
                key={label.id}
                className="text-[10px] px-1 py-0.5 rounded truncate"
                style={{
                  backgroundColor: `${label.color}20`,
                  color: label.color
                }}
              >
                {label.name}
              </span>
            );
          })}
        </div>

        {/* Assignee */}
        {assignee && (
          <Avatar name={assignee.name} size="sm" />
        )}
      </div>
    </div>
  );
}
