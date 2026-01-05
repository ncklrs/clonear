'use client';

import { IssuePriority, PRIORITY_CONFIG } from '@/types';
import { cn } from '@/lib/utils';
import { Minus } from 'lucide-react';

interface PriorityIconProps {
  priority: IssuePriority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  const config = PRIORITY_CONFIG[priority];

  if (priority === 'none') {
    return (
      <Minus
        className={cn('w-4 h-4', className)}
        style={{ color: config.color }}
      />
    );
  }

  // Signal bars for priorities
  const bars = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  const numBars = bars[priority as keyof typeof bars];

  return (
    <div className={cn('flex items-end gap-0.5 h-4 w-4', className)}>
      {[1, 2, 3, 4].map((bar) => (
        <div
          key={bar}
          className="w-0.5 rounded-sm"
          style={{
            height: `${bar * 25}%`,
            backgroundColor: bar <= numBars ? config.color : '#3a3a3d',
          }}
        />
      ))}
    </div>
  );
}
