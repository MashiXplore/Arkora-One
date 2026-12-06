import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-[4px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0078d4]/30 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

    const variants = {
      primary:
        'bg-[#0078d4] hover:bg-[#005faa] text-white shadow-2xs',
      secondary:
        'bg-[#2f3130] hover:bg-[#1a1c1c] text-[#f1f0ef] shadow-2xs border border-[#404752]',
      danger:
        'bg-[#ba1a1a] hover:bg-[#93000a] text-white shadow-2xs',
      outline:
        'border border-[#c0c7d4] dark:border-[#404752] bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] shadow-2xs',
      ghost:
        'bg-transparent text-[#605e5c] dark:text-[#c0c7d4] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130]',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs gap-1.5',
      md: 'h-8 px-3.5 text-xs sm:text-[13px] gap-1.5',
      lg: 'h-9 px-4 text-sm gap-2',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
