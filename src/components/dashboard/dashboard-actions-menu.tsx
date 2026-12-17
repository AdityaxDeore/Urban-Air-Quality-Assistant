'use client';

import Link from 'next/link';
import { BarChart3, BookOpen, MapPin, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface DashboardActionsMenuProps {
  city: string;
}

/**
 * Quiet overflow menu ("...") for secondary dashboard navigation and tools,
 * keeping a single primary CTA prominent on the screen.
 */
export function DashboardActionsMenu({ city }: DashboardActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0"
          aria-label="More dashboard actions"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          More Actions
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href={`/history?city=${encodeURIComponent(city)}`}
            className="flex items-center gap-2 cursor-pointer"
          >
            <BarChart3 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <span>View Historical Trends</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/locations" className="flex items-center gap-2 cursor-pointer">
            <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <span>Compare Cities & Stations</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/methodology" className="flex items-center gap-2 cursor-pointer">
            <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <span>Read AQI Methodology</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
