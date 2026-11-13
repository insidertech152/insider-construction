import React from 'react';
import { cn } from '@/src/lib/utils';
import { Files } from '@phosphor-icons/react';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'min-h-[240px] flex flex-col items-center justify-center p-8 text-center bg-card-bg rounded-lg border border-dashed border-border',
        className
      )}
      {...props}
    >
      <div className="w-12 h-12 flex items-center justify-center text-secondary-400 mb-4 shrink-0">
        {icon || <Files className="w-12 h-12" weight="duotone" />}
      </div>
      <h4 className="text-[16px] font-semibold text-text-primary mb-1.5 leading-snug">{title}</h4>
      {description && (
        <p className="text-[14px] text-secondary-500 max-w-sm leading-relaxed mb-5">
          {description}
        </p>
      )}
      {action && <div className="flex items-center justify-center gap-2 mt-1">{action}</div>}
    </div>
  );
}
