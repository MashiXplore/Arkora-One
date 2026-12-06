import React, { InputHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  size?: 'sm' | 'md';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      size = 'md',
      className,
      id,
      autoComplete = 'off',
      autoCorrect = 'off',
      autoCapitalize = 'none',
      spellCheck = false,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div
        className={clsx(
          'w-full flex flex-col',
          size === 'sm' ? 'gap-1' : 'gap-1.5'
        )}
      >
        {label && (
          <label
            htmlFor={inputId}
            className={clsx(
              'font-semibold text-[#1a1c1c] dark:text-[#f1f0ef]',
              size === 'sm'
                ? 'text-[11px] leading-tight'
                : 'text-xs'
            )}
          >
            {label}
            {props.required && <span className="text-[#ba1a1a] ml-1">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-2.5 text-[#605e5c] dark:text-[#a19f9d] pointer-events-none flex items-center justify-center">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            autoComplete={autoComplete}
            autoCorrect={autoCorrect}
            autoCapitalize={autoCapitalize}
            spellCheck={spellCheck}
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            data-form-type="other"
            aria-autocomplete="none"
            className={twMerge(
              clsx(
                'w-full rounded-[4px] border transition-colors bg-white dark:bg-[#1f2120] text-[#1a1c1c] dark:text-[#f1f0ef] placeholder:text-[#8a8886] focus:outline-none focus:ring-1 focus:ring-[#0078d4]/30 focus:border-[#0078d4] disabled:opacity-50 disabled:bg-[#f4f3f2] dark:disabled:bg-[#252726]',
                size === 'sm'
                  ? 'h-8 px-2.5 py-1 text-xs'
                  : 'h-8 px-3 py-1.5 text-xs sm:text-[13px]',
                error
                  ? 'border-[#ba1a1a] focus:border-[#ba1a1a] focus:ring-[#ba1a1a]/20'
                  : 'border-[#c0c7d4] dark:border-[#404752]',
                leftIcon && (size === 'sm' ? 'pl-8' : 'pl-8'),
                rightIcon && (size === 'sm' ? 'pr-8' : 'pr-8'),
                className
              )
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-2.5 text-[#605e5c] dark:text-[#a19f9d] flex items-center justify-center">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <span className="text-xs font-medium text-[#ba1a1a]">{error}</span>}
        {!error && helperText && (
          <span className="text-xs text-[#605e5c] dark:text-[#a19f9d]">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
