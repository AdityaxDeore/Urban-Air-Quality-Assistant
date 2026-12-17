import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Info,
  MapPin,
  MessageSquare,
  Wind,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AqiDisplay } from '@/components/air-quality/aqi-display';
import { AqiScaleBar } from '@/components/air-quality/aqi-scale-bar';
import { DataFreshnessBadge } from '@/components/air-quality/data-freshness-badge';
import { DataSourceAttribution } from '@/components/air-quality/data-source-attribution';
import { MeasurementStatusIndicator } from '@/components/air-quality/measurement-status-indicator';
import { EmptyState } from '@/components/ui/empty-state';
import { CityTabs } from '@/components/dashboard/city-tabs';
import { DashboardActionsMenu } from '@/components/dashboard/dashboard-actions-menu';
import { DashboardViewControls } from '@/components/dashboard/dashboard-view-controls';
import { WeatherContextCard } from '@/components/dashboard/weather-context-card';
import { airQualityService } from '@/server/services/air-quality.service';
import { weatherService } from '@/server/services/weather.service';
import { formatConcentration } from '@/lib/formatters';

export const metadata: Metadata = {
  title: 'Dashboard - Air Quality Intelligence',
};

interface DashboardProps {
  searchParams?: Promise<{ city?: string; station?: string }>;
}

const SUPPORTED_CITIES = [
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Lucknow',
];

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const selectedCity = resolvedParams.city || 'Delhi';
  const selectedStation = resolvedParams.station;

  // Retrieve validated air quality snapshot and meteorological context from domain services
  const snapshot = await airQualityService.getCurrentAirQuality({
    city: selectedCity,
    stationCode: selectedStation,
  });

  const weather = await weatherService.getWeatherForCity(selectedCity);

  const pm25 = snapshot?.pollutants.find((p) => p.pollutant === 'PM2_5');
  const pm10 = snapshot?.pollutants.find((p) => p.pollutant === 'PM10');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${snapshot?.city || selectedCity} Air Quality`}
        description={`Official CPCB environmental readings for ${snapshot?.station.name || selectedCity}.`}
        breadcrumb={<Breadcrumbs items={[{ label: 'Dashboard' }]} />}
        actions={
          <div className="flex w-full sm:w-auto items-center gap-2">
            <Button
              asChild
              variant="default"
              size="default"
              className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0 gap-2"
            >
              <Link href={`/assistant?city=${encodeURIComponent(selectedCity)}`}>
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Ask AI Assistant</span>
              </Link>
            </Button>
            <DashboardActionsMenu city={selectedCity} />
          </div>
        }
      />

      {/* Quiet City Switcher aligned cleanly to left edge */}
      <div className="flex items-center justify-between gap-4">
        <CityTabs cities={SUPPORTED_CITIES} selectedCity={selectedCity} />
      </div>

      {snapshot ? (
        <>
          {/* Primary Overview + Weather Context (Balanced 12-column desktop grid) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Primary AQI Overview Card (Consolidated from 4 mini stat cards) */}
            <Card className="lg:col-span-7 flex flex-col justify-between">
              <CardHeader className="p-6 pb-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-base font-semibold">
                    National AQI (CPCB)
                  </CardTitle>
                  <MeasurementStatusIndicator status={snapshot.measurementStatus} />
                </div>
                <CardDescription className="flex items-center gap-2 text-xs text-left">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>
                    {snapshot.station.name}, {snapshot.station.state}
                  </span>
                </CardDescription>
              </CardHeader>

              <CardContent className="p-6 pt-2 space-y-6">
                {/* Left-aligned AQI Score + High-contrast Category Badge */}
                <AqiDisplay
                  value={snapshot.aqi}
                  category={snapshot.category}
                  size="lg"
                  align="left"
                />

                {/* AQI Scale bar with exact marker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>CPCB Scale (0–500)</span>
                    <span className="font-medium font-mono text-foreground">
                      Index: {snapshot.aqi ?? 'N/A'}
                    </span>
                  </div>
                  <AqiScaleBar currentValue={snapshot.aqi ?? undefined} />
                </div>

                {/* Combined Primary Drivers Strip (Dominant, PM2.5, PM10) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-lg border border-border bg-muted/40 p-4 text-left">
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground block">Dominant Pollutant</span>
                    <span className="text-lg font-bold text-foreground block">
                      {snapshot.dominantPollutant?.replace('_', '.') || '—'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground block">PM2.5 (24h avg)</span>
                    <span className="text-lg font-bold tabular-nums text-foreground block">
                      {pm25 ? formatConcentration(pm25.concentration, pm25.unit) : 'N/A'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground block">PM10 (24h avg)</span>
                    <span className="text-lg font-bold tabular-nums text-foreground block">
                      {pm10 ? formatConcentration(pm10.concentration, pm10.unit) : 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Provenance and Freshness footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border text-xs">
                  <DataFreshnessBadge observedAt={snapshot.measurementTimestamp} />
                  <DataSourceAttribution
                    source={snapshot.station.provider}
                    stationName={snapshot.station.name}
                    stationId={snapshot.station.stationCode}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Right Weather & Atmospheric Context Column */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <WeatherContextCard weather={weather} city={selectedCity} />

              {/* Quick Methodology Card */}
              <Card className="bg-muted/40">
                <CardContent className="p-4 flex flex-col gap-3 text-xs text-left">
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">
                      Calculated using CPCB National AQI breakpoints ({snapshot.sufficiency.totalValidPollutants} pollutants active). Overall AQI reflects the highest pollutant sub-index, not an average.
                    </span>
                  </div>
                  <div>
                    <Link
                      href="/methodology"
                      className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>Read AQI Methodology →</span>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Interactive Health Guidance + Pollutant Grid */}
          <DashboardViewControls
            pollutants={snapshot.pollutants}
            healthAdvisory={snapshot.healthAdvisory}
            categoryLabel={snapshot.categoryLabel}
            aqi={snapshot.aqi}
          />
        </>
      ) : (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title={`No Air Quality Data for ${selectedCity}`}
              description="Active monitoring stations are currently unavailable for this location. Select another city above or browse all stations."
              icon={Wind}
              action={
                <Button asChild variant="outline">
                  <Link href="/locations">Browse All Stations</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
