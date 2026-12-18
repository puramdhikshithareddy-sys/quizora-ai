import React, { useState } from 'react';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppSection } from '../types';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  hasActiveQuiz: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  hasActiveQuiz,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'welcome', label: 'Welcome' },
    { id: 'notes', label: 'Notes Studio' },
    { id: 'revision', label: 'Weak Topics' },
    { id: 'performance', label: 'Performance' },
  ];

  const handleNavClick = (section: AppSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E8E1FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single line, clean, no subtitle badges) */}
        <button
          type="button"
          onClick={() => handleNavClick('welcome')}
          className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#DB2777] bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded"
        >
          QUIZORA AI
        </button>

        {/* Zone 2: 4 single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5B5273]">
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'notes' && (activeSection === 'quiz' || activeSection === 'results'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded ${
                  isActive
                    ? 'text-[#4C1D95] font-semibold'
                    : 'text-[#5B5273] hover:text-[#1E1633]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-gradient-to-r from-[#6D28D9] to-[#DB2777] rounded-full" />
                )}
              </button>
            );
          })}
          {hasActiveQuiz && (
            <button
              type="button"
              onClick={() => handleNavClick('quiz')}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded ${
                activeSection === 'quiz'
                  ? 'text-[#DB2777] font-semibold'
                  : 'text-[#7C3AED] hover:text-[#5B21B6]'
              }`}
            >
              Active Quiz
              {activeSection === 'quiz' && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-[#DB2777] rounded-full" />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action / account control */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email || user.displayName || 'Student'}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-xs font-semibold text-[#4C1D95] hover:bg-[#EFE9FD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="max-w-[140px] truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Student'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[#6D28D9]" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? 'Connecting...' : 'Sign In'}
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#4C1D95] hover:bg-[#F3EEFC] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E8E1FA] bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                activeSection === item.id
                  ? 'bg-[#F3EEFC] text-[#4C1D95] font-semibold'
                  : 'text-[#5B5273] hover:bg-[#FAF9FE]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {hasActiveQuiz && (
            <button
              type="button"
              onClick={() => handleNavClick('quiz')}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-[#DB2777] hover:bg-pink-50 transition-colors cursor-pointer"
            >
              Resume Active Quiz
            </button>
          )}
          <div className="pt-2 border-t border-[#EFEAFC]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-[#4C1D95] bg-[#F8F5FF] cursor-pointer"
              >
                <span className="truncate">{user.displayName || user.email}</span>
                <LogOut className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
