'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Navigation,
  Radio,
  Sparkles,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { MonitoringStationDto } from '@/features/air-quality/types';
import { cn } from '@/lib/utils';

export interface StationWithDistance extends MonitoringStationDto {
  distanceKm?: number | null;
  distanceFormatted?: string;
}

interface StationMapProps {
  stations: StationWithDistance[];
  userCoords: { lat: number; lon: number } | null;
  selectedCity?: string;
}

// Bounding box for mainland India geographic projection
const INDIA_BOUNDS = {
  minLat: 8.0,
  maxLat: 34.0,
  minLon: 68.0,
  maxLon: 96.0,
};

export function StationMap({ stations, userCoords, selectedCity }: StationMapProps) {
  const [activeStation, setActiveStation] = React.useState<StationWithDistance | null>(null);

  const getCoordinatesPct = (lat: number | null, lon: number | null) => {
    if (lat === null || lon === null) return null;
    const clampedLat = Math.max(INDIA_BOUNDS.minLat, Math.min(INDIA_BOUNDS.maxLat, lat));
    const clampedLon = Math.max(INDIA_BOUNDS.minLon, Math.min(INDIA_BOUNDS.maxLon, lon));

    const x = ((clampedLon - INDIA_BOUNDS.minLon) / (INDIA_BOUNDS.maxLon - INDIA_BOUNDS.minLon)) * 100;
    const y = ((INDIA_BOUNDS.maxLat - clampedLat) / (INDIA_BOUNDS.maxLat - INDIA_BOUNDS.minLat)) * 100;
    return { x, y };
  };

  const userPoint = userCoords ? getCoordinatesPct(userCoords.lat, userCoords.lon) : null;

  return (
    <Card className="relative overflow-hidden border-border bg-card">
      <CardHeader className="p-4 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-left">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <span>CAAQMS Station Network</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Geographic distribution of CPCB Continuous Ambient Air Quality Monitoring Stations.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs font-mono">
              {stations.length} Stations
            </Badge>
            {userCoords && (
              <Badge variant="secondary" className="text-xs gap-1">
                <Navigation className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>GPS Active</span>
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6">
        <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[480px] rounded-lg border border-border bg-muted/40 overflow-hidden flex items-center justify-center">
          {/* Geographic Grid Lines */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <pattern id="geo-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#geo-grid)" />
            <path
              d="M 28% 18% Q 38% 12% 48% 15% T 65% 26% Q 78% 30% 88% 38% T 72% 52% Q 62% 62% 52% 76% T 45% 92% Q 40% 82% 34% 65% T 22% 46% Q 18% 34% 28% 18% Z"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              className="opacity-40"
            />
          </svg>

          {/* User Location Marker if available */}
          {userPoint && (
            <div
              className="absolute z-30 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${userPoint.x}%`, top: `${userPoint.y}%` }}
              title="Your Location"
            >
              <div className="relative flex items-center justify-center">
                <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background shadow-md border-2 border-background">
                  <Navigation className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          )}

          {/* Station Markers */}
          {stations.map((st) => {
            const point = getCoordinatesPct(st.latitude, st.longitude);
            if (!point) return null;

            const isSelected = activeStation?.stationCode === st.stationCode;
            const isCityHighlighted = selectedCity && st.city.toLowerCase() === selectedCity.toLowerCase();

            return (
              <button
                key={st.stationCode}
                type="button"
                onClick={() => setActiveStation(st)}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 min-h-[24px] min-w-[24px] flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                aria-label={`Inspect ${st.name} in ${st.city}`}
              >
                <div className="relative flex items-center justify-center">
                  <div
                    className={cn(
                      'h-3.5 w-3.5 rounded-full border-2 transition-transform duration-150 flex items-center justify-center',
                      isSelected
                        ? 'bg-primary border-background scale-125 z-30'
                        : isCityHighlighted
                          ? 'bg-primary border-background hover:scale-110'
                          : 'bg-card border-primary hover:bg-primary hover:scale-110'
                    )}
                  >
                    <span className="h-1 w-1 rounded-full bg-background" />
                  </div>

                  {(isSelected || isCityHighlighted) && (
                    <div className="absolute top-5 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold font-mono bg-background text-foreground border border-border shadow-sm pointer-events-none">
                      {st.city}
                    </div>
                  )}
                </div>
              </button>
            );
          })}

          {/* Active Station Info Callout Window */}
          {activeStation && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-40 bg-card p-4 rounded-lg border border-border shadow-lg text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-mono">
                      {activeStation.stationCode}
                    </Badge>
                    <span className="text-xs font-semibold text-foreground">{activeStation.city}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-foreground leading-tight">
                    {activeStation.name}
                  </h4>
                  <p className="text-xs text-muted-foreground">{activeStation.state}, India</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setActiveStation(null)}
                  className="h-8 w-8 text-muted-foreground"
                  aria-label="Close station details"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>

              <div className="mt-3 text-xs font-mono space-y-1 bg-muted p-3 rounded-lg border border-border">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Coordinates:</span>
                  <span className="text-foreground">
                    {activeStation.latitude?.toFixed(4)}°N, {activeStation.longitude?.toFixed(4)}°E
                  </span>
                </div>
                {activeStation.distanceFormatted && (
                  <div className="flex justify-between gap-2 text-primary font-semibold">
                    <span>Distance:</span>
                    <span>{activeStation.distanceFormatted}</span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <Button asChild variant="outline" size="sm" className="flex-1 h-9 min-h-[44px] sm:min-h-0 gap-1">
                  <Link
                    href={`/dashboard?city=${encodeURIComponent(activeStation.city)}&station=${encodeURIComponent(
                      activeStation.stationCode
                    )}`}
                  >
                    <span>Open Monitor</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="sm" className="h-9 min-h-[44px] sm:min-h-0">
                  <Link
                    href={`/history?city=${encodeURIComponent(activeStation.city)}&station=${encodeURIComponent(
                      activeStation.stationCode
                    )}`}
                  >
                    History
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Map Guidance Footer */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary inline-block" aria-hidden="true" />
              <span>CPCB Station</span>
            </div>
            {userCoords && (
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-foreground inline-block" aria-hidden="true" />
                <span>Your Location</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>Select any pin to inspect coordinates and open its monitor.</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
