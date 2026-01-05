'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { Ask, AskStatus } from '@/types';
import { AskCard } from './AskCard';
import { cn } from '@/lib/utils';
import { formatDistanceToNow, addDays, addHours, addWeeks } from 'date-fns';
import {
  Inbox,
  Plus,
  Clock,
  AlarmClock,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronDown,
} from 'lucide-react';

type FilterTab = 'all' | 'pending' | 'snoozed';

export function AsksView() {
  const {
    asks,
    asksLoading,
    fetchAsks,
    selectedAskId,
    setSelectedAsk,
    acceptAsk,
    declineAsk,
    snoozeAsk,
    openCreateAskModal,
    getIssueById,
  } = useStore();

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [snoozeMenuAskId, setSnoozeMenuAskId] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    fetchAsks();
  }, [fetchAsks]);

  // Filter asks based on active tab
  const filteredAsks = asks.filter((ask) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending') return ask.status === 'pending';
    if (activeTab === 'snoozed') return ask.status === 'snoozed';
    return true;
  });

  // Get counts for tabs
  const pendingCount = asks.filter((a) => a.status === 'pending').length;
  const snoozedCount = asks.filter((a) => a.status === 'snoozed').length;

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (filteredAsks.length === 0) return;

      const selectedAsk = filteredAsks[selectedIndex];

      switch (e.key) {
        case 'ArrowDown':
        case 'j':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filteredAsks.length - 1));
          break;
        case 'ArrowUp':
        case 'k':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedAsk) {
            setSelectedAsk(selectedAsk.id);
          }
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          if (selectedAsk && selectedAsk.status === 'pending') {
            handleAccept(selectedAsk.id);
          }
          break;
        case 'd':
        case 'D':
          e.preventDefault();
          if (selectedAsk && selectedAsk.status === 'pending') {
            handleDecline(selectedAsk.id);
          }
          break;
        case 's':
        case 'S':
          e.preventDefault();
          if (selectedAsk && selectedAsk.status === 'pending') {
            setSnoozeMenuAskId(selectedAsk.id);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setSnoozeMenuAskId(null);
          break;
      }
    },
    [filteredAsks, selectedIndex, setSelectedAsk]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Reset selected index when filter changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [activeTab]);

  const handleAccept = async (askId: string) => {
    try {
      const result = await acceptAsk(askId);
      // Could show a toast here with link to new issue
      console.log('Created issue:', result.issue.identifier);
    } catch (error) {
      console.error('Failed to accept ask:', error);
    }
  };

  const handleDecline = async (askId: string) => {
    try {
      await declineAsk(askId);
    } catch (error) {
      console.error('Failed to decline ask:', error);
    }
  };

  const handleSnooze = async (askId: string, until: Date) => {
    try {
      await snoozeAsk(askId, until);
      setSnoozeMenuAskId(null);
    } catch (error) {
      console.error('Failed to snooze ask:', error);
    }
  };

  const snoozeOptions = [
    { label: 'Later today', getDate: () => addHours(new Date(), 4) },
    { label: 'Tomorrow', getDate: () => addDays(new Date(), 1) },
    { label: 'Next week', getDate: () => addWeeks(new Date(), 1) },
  ];

  return (
    <div className="flex flex-col h-full bg-[var(--background)]">
      {/* Header */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[var(--muted)]" />
          <h1 className="text-sm font-medium">Asks</h1>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[var(--accent)] text-white rounded-full">
              {pendingCount}
            </span>
          )}
        </div>
        <button
          onClick={openCreateAskModal}
          className="flex items-center gap-1 px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
        >
          <Plus className="w-3 h-3" />
          New Ask
        </button>
      </header>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-[var(--border)]">
        <button
          onClick={() => setActiveTab('all')}
          className={cn(
            'px-3 py-1.5 text-xs font-medium rounded transition-colors',
            activeTab === 'all'
              ? 'bg-[var(--card)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          )}
        >
          All ({asks.length})
        </button>
        <button
          onClick={() => setActiveTab('pending')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors',
            activeTab === 'pending'
              ? 'bg-[var(--card)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          )}
        >
          <Clock className="w-3 h-3" />
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setActiveTab('snoozed')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors',
            activeTab === 'snoozed'
              ? 'bg-[var(--card)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          )}
        >
          <AlarmClock className="w-3 h-3" />
          Snoozed ({snoozedCount})
        </button>
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="flex items-center gap-4 px-4 py-2 text-[10px] text-[var(--muted)] border-b border-[var(--border)]">
        <span>
          <kbd className="kbd">A</kbd> Accept
        </span>
        <span>
          <kbd className="kbd">D</kbd> Decline
        </span>
        <span>
          <kbd className="kbd">S</kbd> Snooze
        </span>
        <span>
          <kbd className="kbd">j/k</kbd> Navigate
        </span>
      </div>

      {/* Asks List */}
      <div className="flex-1 overflow-y-auto p-4">
        {asksLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--muted)]" />
          </div>
        ) : filteredAsks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Inbox className="w-12 h-12 text-[var(--muted)] mb-4" />
            <h3 className="text-sm font-medium mb-1">No asks yet</h3>
            <p className="text-xs text-[var(--muted)] mb-4">
              {activeTab === 'pending'
                ? 'No pending asks to triage'
                : activeTab === 'snoozed'
                ? 'No snoozed asks'
                : 'Create an ask to start triaging requests'}
            </p>
            <button
              onClick={openCreateAskModal}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded transition-colors"
            >
              <Plus className="w-3 h-3" />
              Create Ask
            </button>
          </div>
        ) : (
          <div className="space-y-2 relative">
            {filteredAsks.map((ask, index) => (
              <div key={ask.id} className="relative">
                <AskCard
                  ask={ask}
                  isSelected={index === selectedIndex}
                  onClick={() => {
                    setSelectedIndex(index);
                    setSelectedAsk(ask.id);
                  }}
                  onAccept={() => handleAccept(ask.id)}
                  onDecline={() => handleDecline(ask.id)}
                  onSnooze={() => setSnoozeMenuAskId(ask.id)}
                />

                {/* Snooze Dropdown */}
                {snoozeMenuAskId === ask.id && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setSnoozeMenuAskId(null)}
                    />
                    <div className="absolute right-0 top-full mt-1 z-50 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg overflow-hidden min-w-[160px]">
                      <div className="px-3 py-2 text-xs font-medium text-[var(--muted)] border-b border-[var(--border)]">
                        Snooze until
                      </div>
                      {snoozeOptions.map((option) => (
                        <button
                          key={option.label}
                          onClick={() => handleSnooze(ask.id, option.getDate())}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--card-hover)] transition-colors"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
