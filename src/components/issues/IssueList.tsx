'use client';

import { useStore } from '@/store';
import { IssueRow } from './IssueRow';
import { LayoutGrid, Filter, SlidersHorizontal, ChevronDown } from 'lucide-react';

export function IssueList() {
  const { getFilteredIssues, activeView, searchQuery, setSearchQuery } = useStore();
  const issues = getFilteredIssues();

  const getViewTitle = () => {
    switch (activeView) {
      case 'all':
        return 'All Issues';
      case 'active':
        return 'Active Issues';
      case 'backlog':
        return 'Backlog';
      default:
        return 'Issues';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border)] bg-[var(--card)]">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-[var(--muted)]" />
          <h1 className="text-sm font-medium">{getViewTitle()}</h1>
          <span className="text-xs text-[var(--muted)] bg-[var(--background)] px-1.5 py-0.5 rounded">
            {issues.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1 px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors">
            <Filter className="w-3 h-3" />
            Filter
          </button>
          <button className="flex items-center gap-1 px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors">
            <SlidersHorizontal className="w-3 h-3" />
            Display
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="px-4 py-2 border-b border-[var(--border)] bg-[var(--card)]">
        <input
          type="text"
          placeholder="Search issues..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      {/* Issue List */}
      <div className="flex-1 overflow-y-auto">
        {issues.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-[var(--muted)]">
            <LayoutGrid className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-sm">No issues found</p>
            <p className="text-xs mt-1">
              {searchQuery ? 'Try a different search' : 'Create your first issue'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
