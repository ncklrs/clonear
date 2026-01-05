'use client';

import { useEffect, useCallback } from 'react';
import { useStore } from '@/store';

export function useKeyboardNavigation() {
  const {
    getFilteredIssues,
    selectedIssueId,
    setSelectedIssue,
    openCreateModal,
    isCreateModalOpen,
    updateIssue,
    toggleSidebar,
  } = useStore();

  const issues = getFilteredIssues();

  const getCurrentIndex = useCallback(() => {
    if (!selectedIssueId) return -1;
    return issues.findIndex((issue) => issue.id === selectedIssueId);
  }, [issues, selectedIssueId]);

  const selectNext = useCallback(() => {
    const currentIndex = getCurrentIndex();
    if (currentIndex < issues.length - 1) {
      setSelectedIssue(issues[currentIndex + 1].id);
    } else if (issues.length > 0 && currentIndex === -1) {
      setSelectedIssue(issues[0].id);
    }
  }, [getCurrentIndex, issues, setSelectedIssue]);

  const selectPrevious = useCallback(() => {
    const currentIndex = getCurrentIndex();
    if (currentIndex > 0) {
      setSelectedIssue(issues[currentIndex - 1].id);
    } else if (issues.length > 0 && currentIndex === -1) {
      setSelectedIssue(issues[issues.length - 1].id);
    }
  }, [getCurrentIndex, issues, setSelectedIssue]);

  const selectFirst = useCallback(() => {
    if (issues.length > 0) {
      setSelectedIssue(issues[0].id);
    }
  }, [issues, setSelectedIssue]);

  const selectLast = useCallback(() => {
    if (issues.length > 0) {
      setSelectedIssue(issues[issues.length - 1].id);
    }
  }, [issues, setSelectedIssue]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      // Skip if modal is open (unless it's escape)
      if (isCreateModalOpen && e.key !== 'Escape') {
        return;
      }

      // Global shortcuts
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case 'k':
            // Search (handled elsewhere)
            return;
          case 'b':
            e.preventDefault();
            toggleSidebar();
            return;
        }
      }

      // Navigation shortcuts
      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          selectNext();
          break;

        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          selectPrevious();
          break;

        case 'g':
          if (e.shiftKey) {
            e.preventDefault();
            selectLast();
          } else {
            // Check for 'gg' combo
            e.preventDefault();
            selectFirst();
          }
          break;

        case 'G':
          e.preventDefault();
          selectLast();
          break;

        case 'c':
          e.preventDefault();
          openCreateModal();
          break;

        case 'Escape':
          e.preventDefault();
          setSelectedIssue(null);
          break;

        // Quick status changes
        case '1':
          if (selectedIssueId) {
            e.preventDefault();
            updateIssue(selectedIssueId, { status: 'backlog' });
          }
          break;

        case '2':
          if (selectedIssueId) {
            e.preventDefault();
            updateIssue(selectedIssueId, { status: 'todo' });
          }
          break;

        case '3':
          if (selectedIssueId) {
            e.preventDefault();
            updateIssue(selectedIssueId, { status: 'in_progress' });
          }
          break;

        case '4':
          if (selectedIssueId) {
            e.preventDefault();
            updateIssue(selectedIssueId, { status: 'done' });
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    isCreateModalOpen,
    selectNext,
    selectPrevious,
    selectFirst,
    selectLast,
    openCreateModal,
    setSelectedIssue,
    selectedIssueId,
    updateIssue,
    toggleSidebar,
  ]);

  return {
    selectNext,
    selectPrevious,
    selectFirst,
    selectLast,
  };
}
