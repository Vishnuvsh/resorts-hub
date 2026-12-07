import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { ActiveView, UserProfile } from '../types/resort';

interface NavbarProps {
  activeView: ActiveView;
  savedCount: number;
  user: UserProfile | null;
  authLoading: boolean;
  onNavigate: (view: ActiveView) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Navbar({
  activeView,
  savedCount,
  user,
  authLoading,
  onNavigate,
  onSignIn,
  onSignOut,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: ActiveView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'explore', label: 'Explore' },
    { id: 'districts', label: 'Districts' },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
    { id: 'owner', label: 'Owner Portal' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FBFBF8]/95 backdrop-blur-sm border-b border-[#E4E2DA]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('explore')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C2520] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] rounded"
        >
          Malabar Haven
        </button>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'detail' && item.id === 'explore');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E4D3B] ${
                  isActive
                    ? 'text-[#1E4D3B] border-[#1E4D3B]'
                    : 'text-[#57635B] border-transparent hover:text-[#1C2520] hover:border-[#C5C2B8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email}. Click to sign out.`}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#1C2520] bg-[#F2F4F0] hover:bg-[#E5E9E2] border border-[#E4E2DA] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[170px] truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
            >
              Sign Out · {user.displayName.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
            >
              {authLoading ? 'Connecting…' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1C2520] hover:bg-[#F2F4F0] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E4E2DA] bg-[#FBFBF8] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'detail' && item.id === 'explore');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#1E4D3B] text-white'
                    : 'text-[#1C2520] hover:bg-[#F2F4F0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
