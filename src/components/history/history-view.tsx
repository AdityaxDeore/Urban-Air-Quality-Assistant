'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart3,
  Check,
  Clock,
  Download,
  Layers,
  MapPin,
  MoreHorizontal,
  Share2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AqiTrendChart } from '@/components/charts/aqi-trend-chart';
import { PollutantBreakdownChart } from '@/components/charts/pollutant-breakdown-chart';
import { ComparisonTrendChart, type ComparisonSeries } from '@/components/charts/comparison-trend-chart';
import { formatAqiValue, getAqiCategory, getAqiBadgeVariant } from '@/lib/formatters';
import type { HistoricalAirQualityDto, HistoryTimeRange } from '@/features/air-quality/types';
import { cn } from '@/lib/utils';

export interface HistoryViewProps {
  initialData: HistoricalAirQualityDto;
  comparisonData: HistoricalAirQualityDto[];
  cities: readonly string[];
  currentCity: string;
  currentRange: HistoryTimeRange;
}

const RANGE_OPTIONS: Array<{ value: HistoryTimeRange; label: string }> = [
  { value: '24h', label: '24 Hours' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
];

const COMPARISON_COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];

export function HistoryView({
  initialData,
  comparisonData,
  cities,
  currentCity,
  currentRange,
}: HistoryViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const handleCityChange = (city: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('city', city);
    startTransition(() => {
      router.push(`/history?${params.toString()}`);
    });
  };

  const handleRangeChange = (range: HistoryTimeRange) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('range', range);
    startTransition(() => {
      router.push(`/history?${params.toString()}`);
    });
  };

  const summary = initialData.summary;
  const avgCategory = summary.avgAqi !== null ? getAqiCategory(summary.avgAqi) : null;
  const minCategory = summary.minAqi !== null ? getAqiCategory(summary.minAqi) : null;
  const maxCategory = summary.maxAqi !== null ? getAqiCategory(summary.maxAqi) : null;

  const [isCopied, setIsCopied] = React.useState(false);

  const handleShare = React.useCallback(async () => {
    try {
      if (typeof window !== 'undefined') {
        await navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard write failures cleanly
    }
  }, []);

  const handleExportCsv = React.useCallback(() => {
    const headers = [
      'Timestamp_ISO',
      'Time_Label',
      'Location',
      'Station_Name',
      'Station_Code',
      'AQI',
      'Category',
      'Dominant_Pollutant',
      'PM2_5_ug_m3',
      'PM10_ug_m3',
      'NO2_ug_m3',
      'SO2_ug_m3',
      'CO_mg_m3',
      'O3_ug_m3',
      'NH3_ug_m3',
    ];

    const escapeCsv = (str: string | number | null | undefined) => {
      if (str === null || str === undefined) return '';
      const val = String(str);
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const rows = initialData.dataPoints.map((pt) => [
      escapeCsv(pt.timestamp),
      escapeCsv(pt.label),
      escapeCsv(initialData.location),
      escapeCsv(initialData.station.name),
      escapeCsv(initialData.station.stationCode),
      escapeCsv(pt.aqi),
      escapeCsv(pt.category),
      escapeCsv(pt.dominantPollutant),
      escapeCsv(pt.pm25),
      escapeCsv(pt.pm10),
      escapeCsv(pt.no2),
      escapeCsv(pt.so2),
      escapeCsv(pt.co),
      escapeCsv(pt.o3),
      escapeCsv(pt.nh3),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${currentCity.toLowerCase()}_aqi_history_${currentRange}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [initialData, currentCity, currentRange]);

  // Prepare comparison series
  const comparisonSeries: ComparisonSeries[] = React.useMemo(() => {
    const all = [initialData, ...comparisonData];
    return all.map((item, idx) => ({
      location: item.location,
      stationName: item.station.name,
      color: COMPARISON_COLORS[idx % COMPARISON_COLORS.length] || '#2563eb',
      dataPoints: item.dataPoints,
    }));
  }, [initialData, comparisonData]);

  return (
    <div className={cn('space-y-6 transition-opacity duration-200', isPending && 'opacity-60 pointer-events-none')}>
      {/* Unified Control Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <label htmlFor="history-city-select" className="text-xs font-medium text-muted-foreground">
              City:
            </label>
          </div>
          <Select value={currentCity} onValueChange={handleCityChange}>
            <SelectTrigger id="history-city-select" className="w-[160px] h-10 text-xs">
              <SelectValue placeholder="Select city" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={city} value={city} className="text-xs">
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Quiet Neutral Segmented Time Range */}
          <div
            role="tablist"
            aria-label="History time window"
            className="inline-flex items-center rounded-lg bg-muted p-1 border border-border overflow-x-auto max-w-full"
          >
            {RANGE_OPTIONS.map((opt) => {
              const isActive = opt.value === currentRange;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleRangeChange(opt.value)}
                  className={cn(
                    'rounded-md px-3 py-1.5 min-h-[36px] text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-background text-foreground shadow-sm font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Action Area: Single Primary CTA + Overflow Menu */}
        <div className="flex items-center gap-2 self-start lg:self-auto w-full sm:w-auto">
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={handleExportCsv}
            disabled={initialData.dataPoints.length === 0}
            className="flex-1 sm:flex-initial h-10 min-h-[44px] sm:min-h-0 gap-2"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 shrink-0"
                aria-label="More history options"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                More Options
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleShare} className="flex items-center gap-2 cursor-pointer">
                {isCopied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span>Copy Share Link</span>
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href={`/assistant?city=${encodeURIComponent(currentCity)}&query=${encodeURIComponent(
                    `Is the air quality in ${currentCity} improving or worsening over the last ${currentRange}?`
                  )}`}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Ask AI About Trend</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Unified Period Summary Strip (Combined from 4 separate cards) */}
      <Card>
        <CardContent className="p-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
            {/* Average AQI */}
            <div className="p-4 space-y-2 text-left">
              <span className="text-xs font-medium text-muted-foreground block">
                Period Average AQI
              </span>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-foreground">
                  {formatAqiValue(summary.avgAqi)}
                </span>
                {avgCategory && (
                  <Badge variant={getAqiBadgeVariant(avgCategory.key) as BadgeProps['variant']} className="text-xs">
                    {avgCategory.label}
                  </Badge>
                )}
              </div>
            </div>

            {/* Lowest AQI */}
            <div className="p-4 space-y-2 text-left">
              <span className="text-xs font-medium text-muted-foreground block">
                Lowest Recorded AQI
              </span>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-foreground">
                  {formatAqiValue(summary.minAqi)}
                </span>
                {minCategory && (
                  <Badge variant={getAqiBadgeVariant(minCategory.key) as BadgeProps['variant']} className="text-xs">
                    {minCategory.label}
                  </Badge>
                )}
              </div>
            </div>

            {/* Peak AQI */}
            <div className="p-4 space-y-2 text-left">
              <span className="text-xs font-medium text-muted-foreground block">
                Peak Exposure AQI
              </span>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-foreground">
                  {formatAqiValue(summary.maxAqi)}
                </span>
                {maxCategory && (
                  <Badge variant={getAqiBadgeVariant(maxCategory.key) as BadgeProps['variant']} className="text-xs">
                    {maxCategory.label}
                  </Badge>
                )}
              </div>
            </div>

            {/* Data Completeness */}
            <div className="p-4 space-y-2 text-left">
              <span className="text-xs font-medium text-muted-foreground block">
                Data Completeness
              </span>
              <div className="space-y-1">
                <span className="text-2xl font-bold font-mono tabular-nums text-foreground block">
                  {summary.completenessPercentage.toFixed(1)}%
                </span>
                <span className="text-xs text-muted-foreground block">
                  {summary.validPoints}/{summary.totalPoints} valid intervals
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Analysis Tabs */}
      {initialData.dataPoints.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              title="No Historical Records Available"
              description={`No verified historical readings exist for ${currentCity} across this window. Select a different time range or city above.`}
              icon={BarChart3}
            />
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="aqi-trend" className="space-y-4">
          <TabsList className="grid w-full sm:w-auto grid-cols-3">
            <TabsTrigger value="aqi-trend" className="min-h-[40px] px-3 text-xs gap-2">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AQI Trend</span>
            </TabsTrigger>
            <TabsTrigger value="pollutants" className="min-h-[40px] px-3 text-xs gap-2">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pollutants</span>
            </TabsTrigger>
            <TabsTrigger value="comparison" className="min-h-[40px] px-3 text-xs gap-2">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>City Comparison</span>
            </TabsTrigger>
          </TabsList>

          {/* AQI Trend Tab */}
          <TabsContent value="aqi-trend" className="space-y-4">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left">
                  <div className="space-y-1">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span>{initialData.location} AQI Progression</span>
                      <Badge variant="outline" className="text-xs uppercase font-mono">
                        {currentRange}
                      </Badge>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Historical Index mapped against official CPCB health bands.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Station: {initialData.station.name}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <AqiTrendChart data={initialData.dataPoints} height={360} showBands={true} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pollutants Breakdown Tab */}
          <TabsContent value="pollutants" className="space-y-4">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left">
                  <div className="space-y-1">
                    <CardTitle className="text-base">Pollutant Concentrations</CardTitle>
                    <CardDescription className="text-xs">
                      Measured concentrations with CPCB National Ambient Air Quality Standards (NAAQS) thresholds.
                    </CardDescription>
                  </div>
                  {summary.dominantPollutant && (
                    <Badge variant="secondary" className="text-xs self-start sm:self-auto">
                      Dominant: {summary.dominantPollutantName || summary.dominantPollutant}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <PollutantBreakdownChart data={initialData.dataPoints} height={360} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comparison Tab */}
          <TabsContent value="comparison" className="space-y-4">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left">
                  <div className="space-y-1">
                    <CardTitle className="text-base">Multi-City Comparison</CardTitle>
                    <CardDescription className="text-xs">
                      Side-by-side historical AQI trajectory comparing {initialData.location} with peer cities.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs font-mono self-start sm:self-auto">
                    {comparisonSeries.length} Cities
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0 space-y-6">
                <ComparisonTrendChart series={comparisonSeries} height={360} />

                {/* Mobile Vertical Rows (< md) */}
                <div className="space-y-3 md:hidden">
                  {[initialData, ...comparisonData].map((cityItem) => {
                    const cityAvgCat =
                      cityItem.summary.avgAqi !== null ? getAqiCategory(cityItem.summary.avgAqi) : null;
                    return (
                      <div
                        key={`mob-${cityItem.location}`}
                        className="rounded-lg border border-border bg-card p-4 space-y-3 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                                style={{
                                  backgroundColor:
                                    comparisonSeries.find((s) => s.location === cityItem.location)?.color ||
                                    '#2563eb',
                                }}
                                aria-hidden="true"
                              />
                              <span>{cityItem.location}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">{cityItem.station.name}</span>
                          </div>
                          {cityAvgCat && (
                            <Badge
                              variant={getAqiBadgeVariant(cityAvgCat.key) as BadgeProps['variant']}
                              className="text-xs shrink-0"
                            >
                              Avg {formatAqiValue(cityItem.summary.avgAqi)} · {cityAvgCat.label}
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-xs">
                          <div>
                            <span className="text-muted-foreground block">Lowest</span>
                            <span className="font-mono font-medium">{formatAqiValue(cityItem.summary.minAqi)}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Peak</span>
                            <span className="font-mono font-medium">{formatAqiValue(cityItem.summary.maxAqi)}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Primary</span>
                            <span className="font-medium uppercase">{cityItem.summary.dominantPollutant || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (>= md) */}
                <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted text-muted-foreground font-semibold border-b border-border">
                      <tr>
                        <th className="p-3">Location</th>
                        <th className="p-3">Station</th>
                        <th className="p-3 text-center">Avg AQI</th>
                        <th className="p-3 text-center">Lowest</th>
                        <th className="p-3 text-center">Peak</th>
                        <th className="p-3">Primary Pollutant</th>
                        <th className="p-3 text-right">Completeness</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[initialData, ...comparisonData].map((cityItem) => {
                        const cityAvgCat =
                          cityItem.summary.avgAqi !== null ? getAqiCategory(cityItem.summary.avgAqi) : null;
                        return (
                          <tr key={cityItem.location} className="hover:bg-muted/40">
                            <td className="p-3 font-semibold text-foreground">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                                  style={{
                                    backgroundColor:
                                      comparisonSeries.find((s) => s.location === cityItem.location)?.color ||
                                      '#2563eb',
                                  }}
                                  aria-hidden="true"
                                />
                                <span>{cityItem.location}</span>
                              </div>
                            </td>
                            <td className="p-3 text-muted-foreground">{cityItem.station.name}</td>
                            <td className="p-3 text-center">
                              <div className="inline-flex items-center gap-2">
                                <span className="font-mono font-bold tabular-nums">
                                  {formatAqiValue(cityItem.summary.avgAqi)}
                                </span>
                                {cityAvgCat && (
                                  <Badge
                                    variant={getAqiBadgeVariant(cityAvgCat.key) as BadgeProps['variant']}
                                    className="text-[11px]"
                                  >
                                    {cityAvgCat.label}
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center font-mono tabular-nums text-foreground">
                              {formatAqiValue(cityItem.summary.minAqi)}
                            </td>
                            <td className="p-3 text-center font-mono tabular-nums text-foreground">
                              {formatAqiValue(cityItem.summary.maxAqi)}
                            </td>
                            <td className="p-3 uppercase font-medium">
                              {cityItem.summary.dominantPollutant || 'N/A'}
                            </td>
                            <td className="p-3 text-right font-mono tabular-nums text-muted-foreground">
                              {cityItem.summary.completenessPercentage.toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Attribution & Metadata Footer */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground p-4 rounded-lg border border-border bg-muted/30 text-left">
        <span>Source: {initialData.sourceAttribution}</span>
        <span>Retrieved: {new Date(initialData.retrievedAt).toLocaleString()}</span>
      </div>
    </div>
  );
}
