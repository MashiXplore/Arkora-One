import React, { useRef } from 'react';
import { clsx } from 'clsx';

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  size?: 'sm' | 'md';
  variant?: 'underline' | 'pills';
  ariaLabel?: string;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  size = 'md',
  variant = 'underline',
  ariaLabel = 'Secciones',
  className,
}) => {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let targetIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      targetIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = tabs.length - 1;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      const targetEl = tabRefs.current[targetIndex];
      targetEl?.focus();
      targetEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  const handleSelect = (tabId: string, index: number) => {
    onChange(tabId);
    tabRefs.current[index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  if (variant === 'pills') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={clsx(
          'flex items-center gap-1 p-1 rounded-[6px] bg-[#f4f3f2] dark:bg-[#252726] border border-[#edebe9] dark:border-[#2f3130] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]',
          className
        )}
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleSelect(tab.id, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={clsx(
                'flex items-center rounded-[4px] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/60',
                size === 'sm'
                  ? 'gap-1.5 px-3 py-1 text-xs font-semibold'
                  : 'gap-2 px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold',
                isActive
                  ? 'bg-[#0078d4] text-white shadow-2xs'
                  : 'text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:bg-white/70 dark:hover:bg-[#1f2120]'
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={clsx(
                    'rounded-[4px] font-bold px-1.5 py-0 text-[10px]',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#e3e2e1] text-[#404752] dark:bg-[#2f3130] dark:text-[#c0c7d4]'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={clsx(
        'flex items-center gap-5 border-b border-[#edebe9] dark:border-[#2f3130] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]',
        className
      )}
    >
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => handleSelect(tab.id, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={clsx(
              'flex items-center border-b-2 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4]/60',
              size === 'sm'
                ? 'gap-1.5 px-1 py-2 text-xs font-semibold'
                : 'gap-2 px-1 py-2.5 text-xs sm:text-[13px] font-semibold',
              isActive
                ? 'border-[#0078d4] text-[#0078d4] dark:text-[#a3c9ff]'
                : 'border-transparent text-[#605e5c] dark:text-[#a19f9d] hover:text-[#1a1c1c] dark:hover:text-[#f1f0ef] hover:border-[#c0c7d4]'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'rounded-[4px] font-semibold border',
                  size === 'sm' ? 'px-1.5 py-0 text-[10px]' : 'px-1.5 py-0.5 text-[10px]',
                  isActive
                    ? 'bg-[#eff6fc] text-[#0078d4] border-[#c7e0f4] dark:bg-[#002e5a]/60 dark:text-[#a3c9ff] dark:border-[#004883]'
                    : 'bg-[#f4f3f2] text-[#605e5c] border-[#edebe9] dark:bg-[#252726] dark:text-[#a19f9d] dark:border-[#2f3130]'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
