'use client';

import * as React from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PollutantCard } from '@/components/air-quality/pollutant-card';
import { ShieldAlert, Users, Baby, Bike, Wind } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PollutantSubIndex } from '@/features/air-quality/types';

interface DashboardViewControlsProps {
  pollutants: PollutantSubIndex[];
  healthAdvisory: string;
  categoryLabel: string;
  aqi: number | null;
}

type AudienceGroup = 'general' | 'vulnerable' | 'active';

export function DashboardViewControls({
  pollutants,
  healthAdvisory,
  categoryLabel,
  aqi,
}: DashboardViewControlsProps) {
  const [showWhoStandard, setShowWhoStandard] = React.useState(false);
  const [selectedAudience, setSelectedAudience] = React.useState<AudienceGroup>('general');

  // WHO 2021 Reference limits: PM2.5 = 15 µg/m³, PM10 = 45 µg/m³
  const pm25 = pollutants.find((p) => p.pollutant === 'PM2_5');
  const pm10 = pollutants.find((p) => p.pollutant === 'PM10');

  const pm25WhoMultiplier =
    pm25 && pm25.concentration ? (pm25.concentration / 15).toFixed(1) : null;
  const pm10WhoMultiplier =
    pm10 && pm10.concentration ? (pm10.concentration / 45).toFixed(1) : null;

  const audienceGuidance: Record<AudienceGroup, { title: string; advice: string; icon: typeof Users }> = {
    general: {
      title: 'General Citizen Advisory',
      advice: healthAdvisory,
      icon: Users,
    },
    vulnerable: {
      title: 'Children, Elderly & Sensitive Groups',
      advice:
        (aqi ?? 0) > 200
          ? 'Stay indoors as much as possible and keep windows closed during peak traffic hours. Keep prescribed inhalers accessible and use HEPA indoor filtration if available.'
          : (aqi ?? 0) > 100
            ? 'Limit prolonged outdoor exertion. Wear a well-fitted N95 respirator when spending over 30 minutes near busy corridors.'
            : 'Conditions are suitable for routine outdoor activities. Keep standard medications handy if sensitive.',
      icon: Baby,
    },
    active: {
      title: 'Outdoor Workers, Runners & Cyclists',
      advice:
        (aqi ?? 0) > 200
          ? 'Move high-intensity cardio exercise indoors. Outdoor workers should wear certified particulate-filtering N95 respirators.'
          : (aqi ?? 0) > 100
            ? 'Schedule demanding outdoor activity for afternoon hours when dispersion improves rather than early morning.'
            : 'Suitable conditions for outdoor exercise, cycling, and physical labor.',
      icon: Bike,
    },
  };

  const currentAudience = audienceGuidance[selectedAudience];
  const AudienceIcon = currentAudience.icon;

  return (
    <div className="space-y-6">
      {/* Health Guidance Card */}
      <Card>
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 text-left">
              <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold">
                  Health Guidance
                </CardTitle>
                <CardDescription className="text-xs">
                  {categoryLabel} · Official CPCB Precautions
                </CardDescription>
              </div>
            </div>

            {/* Quiet Segmented Pill Tabs for Audience */}
            <div
              role="tablist"
              aria-label="Audience target for health advisory"
              className="inline-flex items-center rounded-lg bg-muted p-1 text-muted-foreground self-start sm:self-auto border border-border overflow-x-auto max-w-full"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedAudience === 'general'}
                onClick={() => setSelectedAudience('general')}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedAudience === 'general'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'hover:text-foreground hover:bg-background/50'
                )}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All Citizens</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedAudience === 'vulnerable'}
                onClick={() => setSelectedAudience('vulnerable')}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedAudience === 'vulnerable'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'hover:text-foreground hover:bg-background/50'
                )}
              >
                <Baby className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sensitive</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedAudience === 'active'}
                onClick={() => setSelectedAudience('active')}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedAudience === 'active'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'hover:text-foreground hover:bg-background/50'
                )}
              >
                <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active / Outdoor</span>
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0">
          <div className="flex items-start gap-3 rounded-lg bg-muted p-4 border border-border text-left">
            <AudienceIcon className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                {currentAudience.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {currentAudience.advice}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pollutant Breakdown Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
          <div className="space-y-1 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                Pollutant Breakdown
              </h2>
              <Badge variant="outline" className="text-xs font-normal">
                {pollutants.length} Monitored
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Individual measured concentrations and official CPCB sub-indices.
            </p>
          </div>

          {/* WHO Comparison Toggle integrated quietly alongside section */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 min-h-[44px] sm:min-h-0">
              <Switch
                id="who-standard"
                checked={showWhoStandard}
                onCheckedChange={setShowWhoStandard}
                aria-label="Compare with WHO 2021 Guidelines"
              />
              <Label
                htmlFor="who-standard"
                className="text-xs font-medium cursor-pointer select-none text-foreground"
              >
                WHO 2021 Guideline Comparison
              </Label>
            </div>
          </div>
        </div>

        {/* Non-blocking WHO Benchmark Callout when enabled */}
        {showWhoStandard && (pm25WhoMultiplier || pm10WhoMultiplier) && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/60 p-3 text-xs text-left">
            <span className="font-medium text-foreground">WHO 2021 24-hour Guidelines:</span>
            {pm25WhoMultiplier && (
              <Badge variant="secondary" className="text-xs font-mono">
                PM2.5 is {pm25WhoMultiplier}× WHO limit (15 µg/m³)
              </Badge>
            )}
            {pm10WhoMultiplier && (
              <Badge variant="secondary" className="text-xs font-mono">
                PM10 is {pm10WhoMultiplier}× WHO limit (45 µg/m³)
              </Badge>
            )}
          </div>
        )}

        {pollutants.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <EmptyState
                title="No Pollutant Readings Available"
                description="This station has not reported individual pollutant observations for the current window."
                icon={Wind}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pollutants.map((p) => {
              let whoComparisonText = '';
              if (showWhoStandard && p.concentration !== null) {
                if (p.pollutant === 'PM2_5') {
                  whoComparisonText = `WHO limit: 15 µg/m³ (${(p.concentration / 15).toFixed(1)}×)`;
                } else if (p.pollutant === 'PM10') {
                  whoComparisonText = `WHO limit: 45 µg/m³ (${(p.concentration / 45).toFixed(1)}×)`;
                } else if (p.pollutant === 'NO2') {
                  whoComparisonText = `WHO limit: 25 µg/m³ (${(p.concentration / 25).toFixed(1)}×)`;
                }
              }

              return (
                <div key={p.pollutant} className="space-y-1">
                  <PollutantCard
                    name={p.pollutant.replace('_', '.')}
                    concentration={p.concentration}
                    unit={p.unit}
                    subIndex={p.subIndex}
                    category={p.category}
                    averagingPeriod={p.averagingPeriod}
                  />
                  {showWhoStandard && whoComparisonText && (
                    <p className="px-1 text-xs font-medium text-muted-foreground text-left">
                      {whoComparisonText}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
