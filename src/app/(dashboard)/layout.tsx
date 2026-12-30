// src/app/(dashboard)/layout.tsx
// Layout principal del Dashboard con Sidebar y Navbar integrados
// Skill: nextjs-app-router-patterns, react-modernization, enterprise-ui-design

'use client';

import { useState } from 'react';
import { Sidebar } from '@/frontend/components/layout/Sidebar';
import { Navbar } from '@/frontend/components/layout/Navbar';
import { RoutePermissionGuard } from '@/frontend/components/layout/RoutePermissionGuard';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#faf9f8] dark:bg-[#141515] text-[#1a1c1c] dark:text-[#f1f0ef] transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-3.5 sm:p-5">
          <RoutePermissionGuard>{children}</RoutePermissionGuard>
        </main>
      </div>
    </div>
  );
}
