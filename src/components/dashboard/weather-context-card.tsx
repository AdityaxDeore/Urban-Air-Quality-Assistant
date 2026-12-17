'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CloudSun,
  Wind,
  Droplets,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { WeatherObservationDto } from '@/features/weather/types';

export interface WeatherContextCardProps {
  weather: WeatherObservationDto | null;
  city: string;
}

export function WeatherContextCard({ weather, city }: WeatherContextCardProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  if (!weather) {
    return (
      <Card>
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <CloudSun className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Weather Context</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-xs text-muted-foreground text-left">
            Meteorological data is currently unavailable for {city}. Pollutant readings remain active.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="transition-colors">
      <CardHeader className="p-4 pb-2 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <CloudSun className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span>Weather Context</span>
          </CardTitle>
          <Badge
            variant={weather.inversionRisk === 'HIGH' ? 'destructive' : 'secondary'}
            className="text-xs font-medium"
          >
            Inversion: {weather.inversionRisk}
          </Badge>
        </div>
        <CardDescription className="text-xs text-left">
          {weather.condition} · Dispersion: {weather.dispersionPotential}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-foreground">
              {weather.temperature}°C
            </span>
            <span className="text-xs text-muted-foreground">
              Feels {weather.feelsLike}°C
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
            <span className="flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{weather.humidity}%</span>
            </span>
            <span className="flex items-center gap-1">
              <Wind className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                {weather.windSpeed} km/h {weather.windDirection}
              </span>
            </span>
          </div>
        </div>

        {/* Summary & Expand Button */}
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
          <span className="text-left">
            {weather.inversionRisk === 'HIGH'
              ? 'Light winds trapping ground particulates.'
              : weather.windSpeed < 5
                ? 'Calm winds may allow local buildup.'
                : 'Active airflow assists dilution.'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-9 min-h-[44px] sm:min-h-0 px-2 text-xs text-primary shrink-0"
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Hide Details' : 'View Analysis'}</span>
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>
        </div>

        {/* Detailed Scientific Correlation Drawer */}
        {isExpanded && (
          <div className="space-y-3 pt-2 border-t border-border text-xs text-left">
            <div className="p-3 rounded-lg bg-muted border border-border space-y-1">
              <p className="font-semibold text-foreground">Thermal Inversion & Boundary Layer</p>
              <p className="text-muted-foreground leading-relaxed">
                {weather.inversionRisk === 'HIGH'
                  ? 'Cool ground temperatures and calm winds form a shallow boundary layer, restricting vertical mixing near ground level.'
                  : weather.inversionRisk === 'MODERATE'
                    ? 'Moderate atmospheric stability may partially restrict vertical dispersion during morning hours.'
                    : 'Well-mixed atmosphere assists natural upward dispersal of emissions.'}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-muted border border-border space-y-1">
              <p className="font-semibold text-foreground">Ventilation & Aerosol Chemistry</p>
              <p className="text-muted-foreground leading-relaxed">
                Wind at {weather.windSpeed} km/h ({weather.windDirection}) provides{' '}
                <strong className="text-foreground">{weather.dispersionPotential.toLowerCase()}</strong> dilution.{' '}
                {weather.humidity > 70
                  ? `High humidity (${weather.humidity}%) increases hygroscopic swelling of fine aerosols.`
                  : `Relative humidity (${weather.humidity}%) remains moderate.`}
              </p>
            </div>

            <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/60 p-3 rounded-lg border border-border">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Weather shapes pollutant dilution rates rather than creating emissions directly.
              </span>
            </div>

            <div className="pt-1">
              <Link
                href={`/assistant?city=${encodeURIComponent(city)}&query=${encodeURIComponent(
                  `How does the current weather affect air pollution in ${city}?`
                )}`}
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Ask AI about weather impact</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
