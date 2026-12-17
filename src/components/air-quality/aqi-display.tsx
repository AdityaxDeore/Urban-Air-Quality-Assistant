import * as React from 'react';

import { cn } from '@/lib/utils';
import { formatAqiValue, getAqiCategory, getAqiBadgeVariant } from '@/lib/formatters';
import { Badge, type BadgeProps } from '@/components/ui/badge';

export interface AqiDisplayProps {
  /** Numeric AQI value, or null if unavailable */
  value: number | null;
  /** AQI category key (e.g. 'GOOD', 'SEVERE'), or null */
  category: string | null;
  /** Display size */
  size?: 'sm' | 'md' | 'lg';
  /** Horizontal alignment inside container */
  align?: 'left' | 'center';
  className?: string;
}

const sizeClasses = {
  sm: { number: 'text-3xl', label: 'text-xs px-2.5 py-0.5' },
  md: { number: 'text-5xl', label: 'text-sm px-3 py-1' },
  lg: { number: 'text-6xl', label: 'text-sm px-3 py-1' },
} as const;

/**
 * Large AQI number display with high-contrast category badge.
 * Uses semantic color coding + text label (never color alone per WCAG).
 */
const AqiDisplay = React.forwardRef<HTMLDivElement, AqiDisplayProps>(
  ({ value, category, size = 'md', align = 'center', className }, ref) => {
    const isUnavailable = value === null;

    // Derive display values
    const displayValue = formatAqiValue(value);
    const resolved = value !== null ? getAqiCategory(value) : null;
    const resolvedKey = resolved?.key ?? category ?? '';
    const categoryLabel = resolved?.label ?? category ?? 'Unknown';
    const badgeVariant = (resolvedKey ? getAqiBadgeVariant(resolvedKey) : 'outline') as BadgeProps['variant'];

    const { number: numberSize, label: labelSize } = sizeClasses[size];

    const ariaLabel = isUnavailable
      ? 'Air Quality Index: unavailable'
      : `Air Quality Index: ${displayValue}, ${categoryLabel}`;

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col gap-2',
          align === 'left' ? 'items-start text-left' : 'items-center text-center',
          className
        )}
        role="status"
        aria-label={ariaLabel}
      >
        <span
          className={cn(
            'font-bold leading-none tracking-tight tabular-nums',
            numberSize,
            isUnavailable ? 'text-muted-foreground' : 'text-foreground'
          )}
        >
          {displayValue}
        </span>
        <Badge
          variant={isUnavailable ? 'outline' : badgeVariant}
          className={cn('font-semibold', labelSize)}
        >
          {categoryLabel}
        </Badge>
      </div>
    );
  }
);
AqiDisplay.displayName = 'AqiDisplay';

export { AqiDisplay };
