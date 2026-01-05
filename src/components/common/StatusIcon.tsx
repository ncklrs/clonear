'use client';

import { IssueStatus, STATUS_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import {
  Circle,
  CircleDashed,
  CircleDot,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const iconMap = {
  backlog: CircleDashed,
  todo: Circle,
  in_progress: CircleDot,
  in_review: CircleDot,
  done: CheckCircle2,
  cancelled: XCircle,
};

interface StatusIconProps {
  status: IssueStatus;
  className?: string;
}

export function StatusIcon({ status, className }: StatusIconProps) {
  const config = STATUS_CONFIG[status];
  const Icon = iconMap[status];

  return (
    <Icon
      className={cn('w-4 h-4', className)}
      style={{ color: config.color }}
    />
  );
}
