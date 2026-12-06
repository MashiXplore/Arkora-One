import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  return (
    <nav className="flex items-center text-xs font-medium text-[#605e5c] dark:text-[#a19f9d] gap-1.5 py-1">
      <Link
        href="/dashboard"
        className="flex items-center gap-1 hover:text-[#0078d4] dark:hover:text-[#a3c9ff] transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Inicio</span>
      </Link>

      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          <ChevronRight className="w-3.5 h-3.5 text-[#a19f9d]" />
          {item.href ? (
            <Link
              href={item.href}
              className="hover:text-[#0078d4] dark:hover:text-[#a3c9ff] transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[#1a1c1c] dark:text-[#f1f0ef] font-semibold">
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
