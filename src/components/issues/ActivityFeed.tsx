'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store';
import { Avatar } from '@/components/common/Avatar';
import { StatusIcon } from '@/components/common/StatusIcon';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { IssueStatus, IssuePriority, STATUS_CONFIG, PRIORITY_CONFIG } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { Activity, Loader2 } from 'lucide-react';

interface ActivityItem {
  id: string;
  issue_id: string;
  user_id: string;
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
  user_name: string;
  user_avatar: string | null;
}

interface ActivityFeedProps {
  issueId: string;
}

export function ActivityFeed({ issueId }: ActivityFeedProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { getUserById, getProjectById } = useStore();

  const fetchActivities = useCallback(async () => {
    try {
      const response = await fetch(`/api/activities/${issueId}`);
      if (response.ok) {
        const data = await response.json();
        setActivities(data);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setIsLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    setIsLoading(true);
    fetchActivities();
  }, [fetchActivities]);

  const renderActivityContent = (activity: ActivityItem) => {
    const { field, old_value, new_value } = activity;

    switch (field) {
      case 'status':
        return (
          <span className="flex items-center gap-1 flex-wrap">
            changed status from{' '}
            <StatusBadge status={old_value as IssueStatus} />{' '}
            to{' '}
            <StatusBadge status={new_value as IssueStatus} />
          </span>
        );

      case 'priority':
        return (
          <span className="flex items-center gap-1 flex-wrap">
            changed priority from{' '}
            <PriorityBadge priority={old_value as IssuePriority} />{' '}
            to{' '}
            <PriorityBadge priority={new_value as IssuePriority} />
          </span>
        );

      case 'assignee':
        const oldAssignee = old_value ? getUserById(old_value) : null;
        const newAssignee = new_value ? getUserById(new_value) : null;
        if (!old_value && new_value) {
          return (
            <span>
              assigned to <strong>{newAssignee?.name || 'someone'}</strong>
            </span>
          );
        } else if (old_value && !new_value) {
          return <span>removed assignee</span>;
        } else {
          return (
            <span>
              reassigned from <strong>{oldAssignee?.name || 'someone'}</strong> to{' '}
              <strong>{newAssignee?.name || 'someone'}</strong>
            </span>
          );
        }

      case 'project':
        const oldProject = old_value ? getProjectById(old_value) : null;
        const newProject = new_value ? getProjectById(new_value) : null;
        if (!old_value && new_value) {
          return (
            <span>
              added to project <strong>{newProject?.name || 'a project'}</strong>
            </span>
          );
        } else if (old_value && !new_value) {
          return <span>removed from project</span>;
        } else {
          return (
            <span>
              moved from <strong>{oldProject?.name || 'a project'}</strong> to{' '}
              <strong>{newProject?.name || 'a project'}</strong>
            </span>
          );
        }

      case 'title':
        return <span>updated the title</span>;

      case 'description':
        return <span>updated the description</span>;

      default:
        return <span>made a change</span>;
    }
  };

  if (isLoading) {
    return (
      <div className="border-t border-[var(--border)] pt-4">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-[var(--muted)]" />
          <span className="text-sm font-medium">Activity</span>
        </div>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--muted)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-[var(--border)] pt-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-4 h-4 text-[var(--muted)]" />
        <span className="text-sm font-medium">Activity</span>
        <span className="text-xs text-[var(--muted)] bg-[var(--background)] px-1.5 py-0.5 rounded">
          {activities.length}
        </span>
      </div>

      {activities.length === 0 ? (
        <p className="text-sm text-[var(--muted)] text-center py-4">
          No activity yet
        </p>
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => (
            <div key={activity.id} className="flex gap-3 text-sm">
              <Avatar name={activity.user_name} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <span className="font-medium">{activity.user_name}</span>
                  {renderActivityContent(activity)}
                </div>
                <span className="text-xs text-[var(--muted)]">
                  {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: IssueStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-[var(--background)]">
      <StatusIcon status={status} className="w-3 h-3" />
      {config?.label || status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: IssuePriority }) {
  const config = PRIORITY_CONFIG[priority];
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-[var(--background)]">
      <PriorityIcon priority={priority} className="w-3 h-3" />
      {config?.label || priority}
    </span>
  );
}
