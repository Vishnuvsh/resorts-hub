import React from 'react';
import { Building2, Compass, Heart, LogOut, Map, User } from 'lucide-react';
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

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="w-9 h-9 rounded-xl bg-[#0F3D2E] text-[#F9F7F2] flex items-center justify-center shrink-0 shadow-luxury-sm"
    >
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18c2.2-1.8 4.4-1.8 6.6 0s4.4 1.8 6.6 0 3.2-1.4 4.8 0" />
        <path d="M4.5 13.5 10.5 6l4.2 5.2 2.3-2.7 2.5 5" />
        <circle cx="17.5" cy="5.5" r="1.5" fill="#C9922A" stroke="none" />
      </svg>
    </span>
  );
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
  const navItems: { id: ActiveView; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'explore', label: 'Explore', shortLabel: 'Explore', icon: <Compass className="w-4 h-4" aria-hidden="true" /> },
    { id: 'districts', label: 'Districts', shortLabel: 'Districts', icon: <Map className="w-4 h-4" aria-hidden="true" /> },
    { id: 'saved', label: 'Saved', shortLabel: 'Saved', icon: <Heart className="w-4 h-4" aria-hidden="true" /> },
    { id: 'owner', label: 'Owner Portal', shortLabel: 'Host', icon: <Building2 className="w-4 h-4" aria-hidden="true" /> },
  ];

  const isNavActive = (id: ActiveView) =>
    activeView === id || (activeView === 'detail' && id === 'explore');

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F9F7F2]/92 backdrop-blur-md border-b border-[#E4DFD3]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F3D2E] rounded-xl group"
          >
            <BrandMark />
            <div className="text-left leading-none">
              <span className="font-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#15211B] block group-hover:text-[#0F3D2E] transition-colors">
                Malabar Haven
              </span>
              <span className="hidden sm:block text-[11px] font-medium tracking-wide text-[#4E5D55] mt-1">
                Kerala Resorts &amp; Group Stays
              </span>
            </div>
          </button>

          {/* Desktop Center Pill Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-[#F2EFE7]/90 border border-[#E4DFD3]"
          >
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                    active
                      ? 'bg-[#FFFFFF] text-[#0F3D2E] shadow-luxury-sm font-semibold'
                      : 'text-[#4E5D55] hover:text-[#15211B] hover:bg-white/60'
                  }`}
                >
                  <span className={active ? 'text-[#0F3D2E]' : 'text-[#718077]'}>{item.icon}</span>
                  <span>{item.label}</span>
                  {item.id === 'saved' && savedCount > 0 && (
                    <span
                      aria-label={`${savedCount} saved`}
                      className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold rounded-full bg-[#B85D32] text-white tabular-nums"
                    >
                      {savedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Account Control */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email}. Click to sign out.`}
                className="inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#15211B] bg-white hover:bg-[#F2EFE7] border border-[#E4DFD3] rounded-full transition-colors whitespace-nowrap shrink-0 max-w-[190px] cursor-pointer shadow-luxury-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                <span className="w-7 h-7 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                  {user.displayName.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{user.displayName.split(' ')[0]}</span>
                <LogOut className="w-3.5 h-3.5 text-[#718077] shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F3D2E] hover:bg-[#0A2A20] disabled:opacity-60 rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-luxury-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                {authLoading ? 'Connecting…' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Thumb-Friendly Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-[#FFFFFF]/96 backdrop-blur-md border-t border-[#E4DFD3] px-2 h-[64px] flex items-center pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(21,33,27,0.12)]"
      >
        <div className="grid grid-cols-4 gap-1 w-full">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#0F3D2E] bg-[#EAF3EE] font-semibold' : 'text-[#4E5D55]'
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.id === 'saved' && savedCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#B85D32] text-white text-[9px] font-bold tabular-nums">
                      {savedCount}
                    </span>
                  )}
                </span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
