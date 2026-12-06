'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  footer?: React.ReactNode;
  hideHeader?: boolean;
  contentClassName?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
  hideHeader = false,
  contentClassName,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-4xl',
    '3xl': 'max-w-5xl',
    '4xl': 'max-w-6xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-[2px] animate-fadeIn">
      <div
        className={twMerge(
          clsx(
            'w-full bg-white dark:bg-[#1f2120] rounded-[6px] shadow-[0_8px_24px_rgba(0,0,0,0.14)] border border-[#edebe9] dark:border-[#2f3130] flex flex-col overflow-hidden max-h-[92vh] animate-scaleUp',
            sizes[size]
          )
        )}
      >
        {/* Header */}
        {!hideHeader && (
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#edebe9] dark:border-[#2f3130] shrink-0">
            <div>
              {title && (
                <h3 className="text-sm font-bold text-[#1a1c1c] dark:text-[#f1f0ef] leading-tight">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-xs text-[#605e5c] dark:text-[#a19f9d] mt-0.5">
                  {description}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-[#605e5c] hover:text-[#1a1c1c] dark:text-[#a19f9d] dark:hover:text-[#f1f0ef] p-1 rounded-[4px] hover:bg-[#f4f3f2] dark:hover:bg-[#2f3130] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Content */}
        <div className={twMerge(clsx('p-3.5 sm:p-4 overflow-y-auto flex-1', contentClassName))}>{children}</div>

        {/* Footer */}
        {footer && (
          <div className="px-4 py-2.5 bg-[#faf9f8] dark:bg-[#252726] border-t border-[#edebe9] dark:border-[#2f3130] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
