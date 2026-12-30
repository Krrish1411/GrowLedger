import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Wallet, Users2, Menu, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';

interface BottomNavProps {
  onOpenMore: () => void;
  onOpenQuickAdd?: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ onOpenMore, onOpenQuickAdd }) => {
  return (
    <nav
      data-bottom-nav="true"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-card border-t border-line px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] flex items-center justify-around shadow-card select-none"
    >
      {/* 1. Home */}
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center min-w-[60px] min-h-[48px] py-1 px-2 rounded-btn text-xs font-semibold active:scale-[0.94] transition-[transform,color] duration-150 ease-out relative',
            isActive ? 'text-pine-text font-bold' : 'text-muted hover:text-ink'
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cn(
                'inline-flex items-center justify-center px-3.5 py-0.5 mb-0.5 rounded-full transition-colors duration-150',
                isActive ? 'bg-pine-soft' : 'bg-transparent'
              )}
            >
              <Home
                className={cn('w-5 h-5 transition-transform duration-150 ease-out', isActive ? 'scale-[1.06]' : 'scale-100')}
                strokeWidth={isActive ? 2.3 : 1.8}
              />
            </span>
            <span>Home</span>
          </>
        )}
      </NavLink>

      {/* 2. Money (Entries + Accounts) */}
      <NavLink
        to="/transactions"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center min-w-[60px] min-h-[48px] py-1 px-2 rounded-btn text-xs font-semibold active:scale-[0.94] transition-[transform,color] duration-150 ease-out relative',
            isActive ? 'text-pine-text font-bold' : 'text-muted hover:text-ink'
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cn(
                'inline-flex items-center justify-center px-3.5 py-0.5 mb-0.5 rounded-full transition-colors duration-150',
                isActive ? 'bg-pine-soft' : 'bg-transparent'
              )}
            >
              <Wallet
                className={cn('w-5 h-5 transition-transform duration-150 ease-out', isActive ? 'scale-[1.06]' : 'scale-100')}
                strokeWidth={isActive ? 2.3 : 1.8}
              />
            </span>
            <span>Money</span>
          </>
        )}
      </NavLink>

      {/* 3. Centered 56px Raised FAB */}
      {onOpenQuickAdd && (
        <button
          onClick={onOpenQuickAdd}
          className="flex items-center justify-center w-14 h-14 -mt-5 rounded-[18px] gl-brand-badge text-on-accent font-bold shadow-hero border-2 border-card active:scale-[0.93] transition-transform duration-150 ease-out cursor-pointer"
          aria-label="Add Entry"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

      {/* 4. People (Udhar) */}
      <NavLink
        to="/people"
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center justify-center min-w-[60px] min-h-[48px] py-1 px-2 rounded-btn text-xs font-semibold active:scale-[0.94] transition-[transform,color] duration-150 ease-out relative',
            isActive ? 'text-pine-text font-bold' : 'text-muted hover:text-ink'
          )
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={cn(
                'inline-flex items-center justify-center px-3.5 py-0.5 mb-0.5 rounded-full transition-colors duration-150',
                isActive ? 'bg-pine-soft' : 'bg-transparent'
              )}
            >
              <Users2
                className={cn('w-5 h-5 transition-transform duration-150 ease-out', isActive ? 'scale-[1.06]' : 'scale-100')}
                strokeWidth={isActive ? 2.3 : 1.8}
              />
            </span>
            <span>People</span>
          </>
        )}
      </NavLink>

      {/* 5. More */}
      <button
        onClick={onOpenMore}
        className="flex flex-col items-center justify-center min-w-[60px] min-h-[48px] py-1 px-2 rounded-btn text-xs font-semibold text-muted hover:text-ink active:scale-[0.94] transition-[transform,color] duration-150 ease-out cursor-pointer"
        aria-label="Open Navigation Menu"
      >
        <span className="inline-flex items-center justify-center px-3.5 py-0.5 mb-0.5 rounded-full">
          <Menu className="w-5 h-5" strokeWidth={1.8} />
        </span>
        <span>More</span>
      </button>
    </nav>
  );
};
