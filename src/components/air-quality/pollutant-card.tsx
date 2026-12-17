import * as React from 'react';

import { cn } from '@/lib/utils';
import {
  formatAqiValue,
  getAqiCategoryColorClass,
} from '@/lib/formatters';
import { AQI_CATEGORIES } from '@/lib/constants';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export interface PollutantCardProps {
  /** Pollutant display name (e.g. "PM2.5") */
  name: string;
  /** Measured concentration, or null if unavailable */
  concentration: number | null;
  /** Concentration unit (e.g. "µg/m³") */
  unit: string;
  /** Computed sub-index value, or null */
  subIndex: number | null;
  /** AQI category key for the sub-index (e.g. 'GOOD'), or null */
  category: string | null;
  /** Time-averaging period (e.g. "24-hour", "8-hour") */
  averagingPeriod?: string;
  className?: string;
}

/**
 * Card displaying a single pollutant measurement with its sub-index.
 * Always shows text labels alongside color (WCAG compliance).
 */
const PollutantCard = React.forwardRef<HTMLDivElement, PollutantCardProps>(
  (
    {
      name,
      concentration,
      unit,
      subIndex,
      category,
      averagingPeriod,
      className,
    },
    ref
  ) => {
    const categoryInfo = category
      ? (AQI_CATEGORIES[category as keyof typeof AQI_CATEGORIES] ?? null)
      : null;
    const categoryLabel = categoryInfo?.label ?? 'Unknown';

    const ariaLabel = [
      name,
      concentration !== null
        ? `concentration ${concentration} ${unit}`
        : 'concentration unavailable',
      subIndex !== null
        ? `sub-index ${Math.round(subIndex)}, ${categoryLabel}`
        : 'sub-index unavailable',
      averagingPeriod ? `${averagingPeriod} average` : null,
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <Card
        ref={ref}
        className={cn(
          'interactive-hover rounded-lg',
          className
        )}
        aria-label={ariaLabel}
      >
        <CardHeader className="p-4 pb-2 space-y-1">
          <CardTitle className="text-sm font-semibold">{name}</CardTitle>
          {averagingPeriod && (
            <p className="text-xs text-muted-foreground">
              {averagingPeriod} avg
            </p>
          )}
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-2">
          {/* Concentration */}
          <div>
            <span className="text-2xl font-bold tabular-nums text-foreground">
              {concentration !== null ? concentration : '—'}
            </span>
            {concentration !== null && (
              <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
            )}
            {concentration === null && (
              <span className="ml-1 text-xs text-muted-foreground">N/A</span>
            )}
          </div>

          {/* Sub-index */}
          <div className="flex items-center gap-2">
            {subIndex !== null && category ? (
              <>
                <span
                  className={cn(
                    'inline-block h-2.5 w-2.5 shrink-0 rounded-full',
                    getAqiCategoryColorClass(category)
                  )}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {formatAqiValue(subIndex)}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {categoryLabel}
                </span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                Sub-index: N/A
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
);
PollutantCard.displayName = 'PollutantCard';

export { PollutantCard };
