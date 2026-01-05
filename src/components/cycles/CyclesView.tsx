'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { Cycle, Issue, IssueStatus, STATUS_CONFIG } from '@/types';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import { format, differenceInDays, isAfter, isBefore } from 'date-fns';
import {
  ChevronDown,
  ChevronRight,
  Calendar,
  Target,
  Plus,
  MoreHorizontal,
} from 'lucide-react';

export function CyclesView() {
  const { cycles, issues, setSelectedIssue, selectedIssueId, getUserById } = useStore();
  const [expandedCycles, setExpandedCycles] = useState<Set<string>>(
    new Set(cycles.filter(c => c.status === 'active').map(c => c.id))
  );

  const toggleCycle = (cycleId: string) => {
    setExpandedCycles(prev => {
      const next = new Set(prev);
      if (next.has(cycleId)) {
        next.delete(cycleId);
      } else {
        next.add(cycleId);
      }
      return next;
    });
  };

  const getIssuesForCycle = (cycleId: string) => {
    return issues.filter(issue => issue.cycleId === cycleId);
  };

  const unassignedIssues = issues.filter(issue => !issue.cycleId);

  const sortedCycles = [...cycles].sort((a, b) => {
    const statusOrder = { active: 0, upcoming: 1, completed: 2 };
    return statusOrder[a.status] - statusOrder[b.status];
  });

  return (
    <div className="flex flex-col h-full bg-[var(--background)]">
      {/* Header */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border)]">
        <h1 className="text-sm font-medium">Cycles</h1>
        <button className="flex items-center gap-1 px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors">
          <Plus className="w-3 h-3" />
          New Cycle
        </button>
      </header>

      {/* Cycles List */}
      <div className="flex-1 overflow-y-auto">
        {sortedCycles.map(cycle => (
          <CycleSection
            key={cycle.id}
            cycle={cycle}
            issues={getIssuesForCycle(cycle.id)}
            isExpanded={expandedCycles.has(cycle.id)}
            onToggle={() => toggleCycle(cycle.id)}
            onSelectIssue={setSelectedIssue}
            selectedIssueId={selectedIssueId}
            getUserById={getUserById}
          />
        ))}

        {/* Unassigned Issues */}
        {unassignedIssues.length > 0 && (
          <div className="border-t border-[var(--border)] mt-4">
            <div className="px-4 py-3">
              <h3 className="text-sm font-medium text-[var(--muted)]">
                No Cycle ({unassignedIssues.length})
              </h3>
            </div>
            <div className="px-2">
              {unassignedIssues.map(issue => (
                <CycleIssueRow
                  key={issue.id}
                  issue={issue}
                  isSelected={selectedIssueId === issue.id}
                  onClick={() => setSelectedIssue(issue.id)}
                  getUserById={getUserById}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface CycleSectionProps {
  cycle: Cycle;
  issues: Issue[];
  isExpanded: boolean;
  onToggle: () => void;
  onSelectIssue: (id: string) => void;
  selectedIssueId: string | null;
  getUserById: (id: string) => { name: string } | undefined;
}

function CycleSection({
  cycle,
  issues,
  isExpanded,
  onToggle,
  onSelectIssue,
  selectedIssueId,
  getUserById,
}: CycleSectionProps) {
  const completedCount = issues.filter(i => i.status === 'done').length;
  const progress = issues.length > 0 ? (completedCount / issues.length) * 100 : 0;

  const today = new Date();
  const daysRemaining = differenceInDays(cycle.endDate, today);
  const totalDays = differenceInDays(cycle.endDate, cycle.startDate);
  const daysPassed = differenceInDays(today, cycle.startDate);
  const timeProgress = totalDays > 0 ? Math.min(100, Math.max(0, (daysPassed / totalDays) * 100)) : 0;

  const getStatusBadge = () => {
    switch (cycle.status) {
      case 'active':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-500">
            Active
          </span>
        );
      case 'upcoming':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-500">
            Upcoming
          </span>
        );
      case 'completed':
        return (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--muted)]/20 text-[var(--muted)]">
            Completed
          </span>
        );
    }
  };

  return (
    <div className="border-b border-[var(--border)]">
      {/* Cycle Header */}
      <button
        onClick={onToggle}
        className="flex items-center gap-2 w-full px-4 py-3 hover:bg-[var(--card-hover)] transition-colors text-left"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
        ) : (
          <ChevronRight className="w-4 h-4 text-[var(--muted)]" />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{cycle.name}</span>
            {getStatusBadge()}
            <span className="text-xs text-[var(--muted)]">
              {issues.length} issues
            </span>
          </div>

          <div className="flex items-center gap-4 mt-1 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {format(cycle.startDate, 'MMM d')} - {format(cycle.endDate, 'MMM d')}
            </span>
            {cycle.status === 'active' && (
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" />
                {daysRemaining > 0 ? `${daysRemaining} days left` : 'Ending today'}
              </span>
            )}
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-[var(--card)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-[var(--muted)] w-8 text-right">
            {Math.round(progress)}%
          </span>
        </div>
      </button>

      {/* Issues */}
      {isExpanded && (
        <div className="px-2 pb-2">
          {issues.length === 0 ? (
            <p className="px-4 py-2 text-sm text-[var(--muted)]">
              No issues in this cycle
            </p>
          ) : (
            issues.map(issue => (
              <CycleIssueRow
                key={issue.id}
                issue={issue}
                isSelected={selectedIssueId === issue.id}
                onClick={() => onSelectIssue(issue.id)}
                getUserById={getUserById}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface CycleIssueRowProps {
  issue: Issue;
  isSelected: boolean;
  onClick: () => void;
  getUserById: (id: string) => { name: string } | undefined;
}

function CycleIssueRow({ issue, isSelected, onClick, getUserById }: CycleIssueRowProps) {
  const assignee = issue.assigneeId ? getUserById(issue.assigneeId) : null;

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 w-full px-4 py-2 rounded text-left transition-colors',
        isSelected
          ? 'bg-[var(--accent)] text-white'
          : 'hover:bg-[var(--card-hover)]'
      )}
    >
      <StatusIcon status={issue.status} className="w-4 h-4 flex-shrink-0" />

      <span className="text-xs text-[var(--muted)] font-mono flex-shrink-0">
        {issue.identifier}
      </span>

      <span className={cn(
        'flex-1 text-sm truncate',
        issue.status === 'done' && 'line-through opacity-60'
      )}>
        {issue.title}
      </span>

      <PriorityIcon priority={issue.priority} className="w-3 h-3 flex-shrink-0" />

      {assignee && (
        <Avatar name={assignee.name} size="sm" />
      )}
    </button>
  );
}
