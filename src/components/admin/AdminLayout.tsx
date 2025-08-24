import React, { useState } from 'react';
import AdminSidebar from './AdminSidebar';
import { Outlet } from 'react-router-dom';

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#1A1A1A] transition-colors duration-300">
      <AdminSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <main className="flex-1 p-4 md:p-8 pt-20 md:pt-24 bg-gradient-to-br from-[#1A1A1A] to-[#0F0F0F] min-h-screen relative">
        {/* Mobile menu button - positioned in top-left corner */}
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="md:hidden fixed top-6 left-6 z-50 p-3 bg-[#2A2E33] border border-[#94fc13]/30 rounded-lg text-[#94fc13] hover:bg-[#94fc13]/10 transition-colors shadow-lg"
          aria-label="Open admin menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="max-w-7xl mx-auto px-2 md:px-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
}