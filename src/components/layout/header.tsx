'use client';

import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { CitySelectorMenu } from '@/components/layout/city-selector-menu';

interface HeaderProps {
  readonly onMenuToggle?: () => void;
}

/**
 * Application header with mobile menu toggle, interactive city switcher, and 1-click smooth theme toggle.
 */
export function Header({ onMenuToggle }: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-40 flex h-14 items-center border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 px-4 md:px-6 transition-colors duration-200"
      role="banner"
    >
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4">
        {/* Mobile menu toggle (>= 44px tap target) */}
        <div className="flex items-center gap-3">
          {onMenuToggle && (
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-11 w-11"
              onClick={onMenuToggle}
              aria-label="Toggle navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* Right side controls: City Switcher + Theme Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <CitySelectorMenu />
          <div className="h-4 w-px bg-border hidden sm:block" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
