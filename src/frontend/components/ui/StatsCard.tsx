import React from 'react';
import { clsx } from 'clsx';

export interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: {
    value: string | number;
    isPositive?: boolean;
  };
  description?: string;
  className?: string;
  isLoading?: boolean;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  icon,
  trend,
  description,
  className,
}) => {
  return (
    <div
      className={clsx(
        'p-4 rounded-[6px] bg-white dark:bg-[#1f2120] border border-[#edebe9] dark:border-[#2f3130] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between transition-all hover:border-[#c0c7d4] dark:hover:border-[#404752]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold text-[#605e5c] dark:text-[#a19f9d] uppercase tracking-wider">
          {title}
        </span>
        {icon && (
          <div className="p-2 rounded-[4px] bg-[#eff6fc] dark:bg-[#002e5a]/50 text-[#0078d4] dark:text-[#a3c9ff] border border-[#c7e0f4] dark:border-[#004883]">
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2.5">
        <div className="text-2xl font-bold text-[#1a1c1c] dark:text-[#f1f0ef]">
          {value}
        </div>
        {trend && (
          <div className="mt-1 flex items-center gap-1 text-xs">
            <span
              className={clsx(
                'font-semibold',
                trend.isPositive ? 'text-[#107c10]' : 'text-[#ba1a1a]'
              )}
            >
              {trend.value}
            </span>
            {description && (
              <span className="text-[#605e5c] dark:text-[#a19f9d]">{description}</span>
            )}
          </div>
        )}
        {!trend && description && (
          <p className="mt-1 text-xs text-[#605e5c] dark:text-[#a19f9d]">{description}</p>
        )}
      </div>
    </div>
  );
};
