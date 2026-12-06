import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  className,
  size = 'md',
}) => {
  const variants = {
    success:
      'bg-[#dff6dd] text-[#107c10] dark:bg-emerald-950/40 dark:text-emerald-400 border-[#a8e0a4] dark:border-emerald-800',
    warning:
      'bg-[#fff4ce] text-[#d83b01] dark:bg-amber-950/40 dark:text-amber-400 border-[#f2d57e] dark:border-amber-800',
    danger:
      'bg-[#fde7e9] text-[#ba1a1a] dark:bg-rose-950/40 dark:text-rose-400 border-[#f1bbbc] dark:border-rose-800',
    info:
      'bg-[#eff6fc] text-[#0078d4] dark:bg-[#002e5a]/50 dark:text-[#a3c9ff] border-[#c7e0f4] dark:border-[#004883]',
    neutral:
      'bg-[#f4f3f2] text-[#404752] dark:bg-[#252726] dark:text-[#c0c7d4] border-[#edebe9] dark:border-[#2f3130]',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2 py-0.5 text-xs',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center font-semibold rounded-[4px] border',
          variants[variant],
          sizes[size],
          className
        )
      )}
    >
      {children}
    </span>
  );
};
