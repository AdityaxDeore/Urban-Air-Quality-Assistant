'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  Compass,
  Download,
  ExternalLink,
  Grid,
  Info,
  Loader2,
  Map,
  MapPin,
  MoreHorizontal,
  Navigation,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatAqiValue, getAqiCategory, getAqiBadgeVariant } from '@/lib/formatters';
import type { LocationComparisonDto, MonitoringStationDto } from '@/features/air-quality/types';
import { cn } from '@/lib/utils';
import { StationMap } from './station-map';

export interface StationWithDistance extends MonitoringStationDto {
  distanceKm?: number | null;
  distanceFormatted?: string;
}

export interface LocationsViewProps {
  initialStations: StationWithDistance[];
  initialComparison: LocationComparisonDto;
  featuredCities: Array<{ name: string; state: string; stationCount: number }>;
}

export function LocationsView({
  initialStations,
  initialComparison,
  featuredCities,
}: LocationsViewProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [stations, setStations] = React.useState<StationWithDistance[]>(initialStations);
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  // Geolocation state
  const [geoStatus, setGeoStatus] = React.useState<
    'idle' | 'locating' | 'granted' | 'denied' | 'error' | 'unsupported'
  >('idle');
  const [userCoords, setUserCoords] = React.useState<{ lat: number; lon: number } | null>(null);
  const [geoErrorMsg, setGeoErrorMsg] = React.useState<string | null>(null);

  // View mode for directory (grid vs geographic map)
  const [directoryViewMode, setDirectoryViewMode] = React.useState<'grid' | 'map'>('grid');

  // Multi-city comparison state
  const [selectedComparisonCities, setSelectedComparisonCities] = React.useState<string[]>([
    'Delhi',
    'Mumbai',
    'Bengaluru',
  ]);
  const [comparisonData, setComparisonData] = React.useState<LocationComparisonDto>(initialComparison);
  const [isComparing, setIsComparing] = React.useState(false);
  const [comparisonError, setComparisonError] = React.useState<string | null>(null);

  // Export comparison matrix as RFC 4180 CSV
  const handleExportComparisonCsv = React.useCallback(() => {
    const headers = [
      'City',
      'Monitoring_Station',
      'Station_Code',
      'Current_AQI',
      'Category',
      'Dominant_Pollutant',
      'PM2_5_ug_m3',
      'PM10_ug_m3',
      'Health_Advisory',
    ];

    const escapeCsv = (str: string | number | null | undefined) => {
      if (str === null || str === undefined) return '';
      const val = String(str);
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const rows = comparisonData.locations.map((loc) => [
      escapeCsv(loc.city),
      escapeCsv(loc.stationName),
      escapeCsv(loc.stationCode),
      escapeCsv(loc.aqi),
      escapeCsv(loc.categoryLabel),
      escapeCsv(loc.dominantPollutant),
      escapeCsv(loc.pm25),
      escapeCsv(loc.pm10),
      escapeCsv(loc.healthAdvisory),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cpcb_metro_comparison_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [comparisonData]);

  // Geolocation trigger with explicit browser permission
  const handleFindNearbyStations = () => {
    if (!navigator.geolocation) {
      setGeoStatus('unsupported');
      setGeoErrorMsg('Device geolocation is unavailable in this browser. Search for your city below instead.');
      return;
    }

    setGeoStatus('locating');
    setGeoErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setUserCoords({ lat, lon });
        setGeoStatus('granted');

        try {
          setIsSearching(true);
          setSearchError(null);
          const res = await fetch(`/api/v1/locations/search?lat=${lat}&lon=${lon}&maxDistanceKm=250`);
          if (!res.ok) {
            throw new Error('Could not load nearby monitoring stations.');
          }
          const json = await res.json();
          const results = json.data?.results ?? (Array.isArray(json) ? json : []);
          setStations(results);
        } catch (err) {
          setSearchError(err instanceof Error ? err.message : 'Unable to fetch nearby stations.');
        } finally {
          setIsSearching(false);
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGeoStatus('denied');
          setGeoErrorMsg(
            'Location permission was declined. Enable location permissions in your browser settings or search manually below.'
          );
        } else {
          setGeoStatus('error');
          setGeoErrorMsg('Could not detect your coordinates right now. Please search by city or station name.');
        }
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  // Search input change handler
  const runSearch = async (q: string) => {
    setSearchError(null);

    if (!q.trim()) {
      if (userCoords) {
        setIsSearching(true);
        try {
          const res = await fetch(
            `/api/v1/locations/search?lat=${userCoords.lat}&lon=${userCoords.lon}&maxDistanceKm=250`
          );
          if (res.ok) {
            const json = await res.json();
            const results = json.data?.results ?? (Array.isArray(json) ? json : []);
            setStations(results);
          }
        } catch {
          setSearchError('Unable to refresh nearby stations. Showing initial list.');
        } finally {
          setIsSearching(false);
        }
      } else {
        setStations(initialStations);
      }
      return;
    }

    setIsSearching(true);
    try {
      const url = userCoords
        ? `/api/v1/locations/search?q=${encodeURIComponent(q)}&lat=${userCoords.lat}&lon=${userCoords.lon}`
        : `/api/v1/locations/search?q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error('Station search failed. Please check your search term and try again.');
      }
      const json = await res.json();
      const results = json.data?.results ?? (Array.isArray(json) ? json : []);
      setStations(results);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to search stations right now. Please try again.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    void runSearch(q);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    void runSearch('');
  };

  // Toggle city in comparison selection
  const handleToggleComparisonCity = async (cityName: string) => {
    setComparisonError(null);
    let nextCities: string[];
    if (selectedComparisonCities.includes(cityName)) {
      if (selectedComparisonCities.length <= 2) {
        setComparisonError('Select at least 2 cities to compare side by side.');
        return;
      }
      nextCities = selectedComparisonCities.filter((c) => c !== cityName);
    } else {
      if (selectedComparisonCities.length >= 5) {
        setComparisonError('You can compare up to 5 cities at a time. Deselect a city first.');
        return;
      }
      nextCities = [...selectedComparisonCities, cityName];
    }

    setSelectedComparisonCities(nextCities);
    setIsComparing(true);
    try {
      const res = await fetch(`/api/v1/air-quality/compare?cities=${encodeURIComponent(nextCities.join(','))}`);
      if (!res.ok) {
        throw new Error('Failed to load comparison matrix. Please try again.');
      }
      const json = await res.json();
      if (json.data) {
        setComparisonData(json.data);
      }
    } catch (err) {
      setComparisonError(
        err instanceof Error ? err.message : 'Could not update comparison data. Please retry.'
      );
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Actionable Geolocation Warning Banner */}
      {(geoStatus === 'denied' || geoStatus === 'error' || geoStatus === 'unsupported') && geoErrorMsg && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200 text-xs text-left"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div>
              <strong className="font-semibold">Location notice:</strong> {geoErrorMsg}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {geoStatus !== 'unsupported' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFindNearbyStations}
                className="h-9 min-h-[44px] sm:min-h-0 text-xs"
              >
                Try Again
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setGeoStatus('idle')}
              className="h-9 min-h-[44px] sm:min-h-0 text-xs"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Main Tabs + Single Primary CTA */}
      <Tabs defaultValue="directory" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <TabsList className="grid w-full sm:w-auto grid-cols-2">
            <TabsTrigger value="directory" className="min-h-[40px] px-4 text-xs gap-2">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Station Directory</span>
            </TabsTrigger>
            <TabsTrigger value="compare" className="min-h-[40px] px-4 text-xs gap-2">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Compare Metros</span>
            </TabsTrigger>
          </TabsList>

          {/* Single Primary Brand-Filled Action */}
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={handleFindNearbyStations}
            disabled={geoStatus === 'locating'}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 gap-2"
          >
            {geoStatus === 'locating' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Finding Nearby Stations...</span>
              </>
            ) : (
              <>
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>{geoStatus === 'granted' ? 'Refresh Nearby Stations' : 'Find Nearby Stations'}</span>
              </>
            )}
          </Button>
        </div>

        {/* Tab 1: Station Directory & Search */}
        <TabsContent value="directory" className="space-y-6">
          {/* Search Input Card */}
          <Card>
            <CardContent className="p-4 sm:p-6 space-y-3">
              <div className="space-y-2 text-left">
                <Label htmlFor="station-search" className="text-xs font-medium text-foreground">
                  Search Stations or Cities
                </Label>
                <div className="relative flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="station-search"
                      type="search"
                      value={searchQuery}
                      onChange={handleSearchChange}
                      placeholder="Type a city (Delhi, Mumbai, Bengaluru), station name, or state..."
                      className="pl-9 pr-10 h-11 sm:h-10 text-sm"
                      aria-invalid={Boolean(searchError)}
                      aria-describedby={searchError ? 'station-search-error' : 'station-search-help'}
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>
                  {searchQuery && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleClearSearch}
                      className="h-11 sm:h-10 px-3 shrink-0"
                    >
                      Clear Filter
                    </Button>
                  )}
                </div>
                {searchError ? (
                  <p id="station-search-error" role="alert" className="text-xs text-destructive text-left">
                    {searchError}
                  </p>
                ) : (
                  <p id="station-search-help" className="text-xs text-muted-foreground text-left">
                    Showing official CPCB Continuous Ambient Air Quality Monitoring Stations.
                  </p>
                )}
              </div>

              {geoStatus === 'granted' && userCoords && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground bg-muted p-3 rounded-lg border border-border">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>
                      Sorted by distance from your location ({userCoords.lat.toFixed(3)}°N, {userCoords.lon.toFixed(3)}°E)
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">Haversine Distance</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Featured Cities Section */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground text-left">
              Monitored Metros ({featuredCities.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {featuredCities.map((city) => (
                <Link
                  key={city.name}
                  href={`/dashboard?city=${encodeURIComponent(city.name)}`}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                >
                  <Card className="interactive-hover h-full">
                    <CardHeader className="p-4 pb-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-semibold group-hover:text-primary transition-colors text-left">
                          {city.name}
                        </CardTitle>
                        <Badge variant="secondary" className="text-xs font-mono shrink-0">
                          {city.stationCount}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs text-left">
                        {city.state}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                        <span>View Live AQI</span>
                        <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Station Results Section (Grid vs Map) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2 text-left">
                <MapPin className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Stations ({stations.length})</span>
              </h2>
              <div className="flex items-center gap-3">
                {searchQuery && (
                  <span className="text-xs text-muted-foreground">
                    Filter: &quot;{searchQuery}&quot;
                  </span>
                )}
                {/* View Mode Toggle: Grid vs Geo Map */}
                <div className="inline-flex rounded-lg border border-border p-1 bg-muted">
                  <Button
                    type="button"
                    variant={directoryViewMode === 'grid' ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setDirectoryViewMode('grid')}
                    className={cn(
                      'h-8 min-h-[36px] text-xs px-3 gap-1.5',
                      directoryViewMode === 'grid' && 'bg-background text-foreground shadow-sm'
                    )}
                  >
                    <Grid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>List</span>
                  </Button>
                  <Button
                    type="button"
                    variant={directoryViewMode === 'map' ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setDirectoryViewMode('map')}
                    className={cn(
                      'h-8 min-h-[36px] text-xs px-3 gap-1.5',
                      directoryViewMode === 'map' && 'bg-background text-foreground shadow-sm'
                    )}
                  >
                    <Map className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Map</span>
                  </Button>
                </div>
              </div>
            </div>

            {directoryViewMode === 'map' ? (
              <StationMap
                stations={stations}
                userCoords={userCoords}
                selectedCity={searchQuery || undefined}
              />
            ) : stations.length === 0 ? (
              <Card>
                <CardContent className="p-6">
                  <EmptyState
                    title="No Monitoring Stations Found"
                    description={
                      searchQuery
                        ? `No monitoring stations matched "${searchQuery}". Try another city name or clear your filter.`
                        : 'No monitoring stations are currently available.'
                    }
                    icon={Search}
                    action={
                      searchQuery ? (
                        <Button type="button" variant="outline" onClick={handleClearSearch} className="min-h-[44px] sm:min-h-0">
                          Clear Search Filter
                        </Button>
                      ) : undefined
                    }
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stations.map((st) => (
                  <Card key={st.stationCode} className="flex flex-col justify-between interactive-hover">
                    <CardHeader className="p-4 pb-2 space-y-1 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <CardTitle className="text-sm font-semibold leading-tight truncate">
                            {st.name}
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">
                            {st.city}, {st.state}
                          </CardDescription>
                        </div>
                        {st.distanceFormatted && (
                          <Badge variant="outline" className="text-xs font-mono shrink-0">
                            {st.distanceFormatted}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="p-4 pt-2 space-y-3">
                      <div className="text-xs text-muted-foreground font-mono space-y-1 bg-muted p-3 rounded-lg border border-border text-left">
                        <div>
                          Code: <strong className="text-foreground">{st.stationCode}</strong>
                        </div>
                        {st.latitude !== null && st.longitude !== null && (
                          <div>
                            Coords: {st.latitude.toFixed(4)}°N, {st.longitude.toFixed(4)}°E
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="flex-1 h-9 min-h-[44px] sm:min-h-0 text-xs gap-1"
                        >
                          <Link
                            href={`/dashboard?city=${encodeURIComponent(st.city)}&station=${encodeURIComponent(st.stationCode)}`}
                          >
                            <span>View Station</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-9 min-h-[44px] sm:min-h-0 text-xs px-3"
                        >
                          <Link
                            href={`/history?city=${encodeURIComponent(st.city)}&station=${encodeURIComponent(st.stationCode)}`}
                          >
                            History
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 2: Multi-City Comparison Workbench */}
        <TabsContent value="compare" className="space-y-6">
          <Card>
            <CardHeader className="p-4 sm:p-6 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 text-left">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Scale className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>City Comparison</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Select 2 to 5 Indian cities to compare current AQI and pollutant concentrations.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isComparing && (
                    <Badge variant="outline" className="gap-1.5 text-xs">
                      <Loader2 className="h-3 w-3 animate-spin text-primary" aria-hidden="true" />
                      <span>Updating...</span>
                    </Badge>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={handleExportComparisonCsv}
                    className="h-10 min-h-[44px] sm:min-h-0 gap-2"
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
                        className="h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0"
                        aria-label="More comparison options"
                      >
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel className="text-xs text-muted-foreground">
                        Comparison Tools
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link
                          href={`/assistant?city=${encodeURIComponent(
                            comparisonData.locations[0]?.city || 'Delhi'
                          )}&query=${encodeURIComponent(
                            `How does ${selectedComparisonCities.join(' compare with ')} in air quality today?`
                          )}`}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          <span>Ask AI About Comparison</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          href={`/history?city=${encodeURIComponent(comparisonData.locations[0]?.city || 'Delhi')}`}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <BarChart3 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          <span>View Historical Charts</span>
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6 pt-0 space-y-6">
              {/* City Selection Pills */}
              <div className="space-y-2 text-left">
                <span className="text-xs font-medium text-foreground block">
                  Select Cities (2 to 5):
                </span>
                <div className="flex flex-wrap gap-2">
                  {featuredCities.map((city) => {
                    const isSelected = selectedComparisonCities.includes(city.name);
                    return (
                      <button
                        key={city.name}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleToggleComparisonCity(city.name)}
                        className={cn(
                          'px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors border inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isSelected
                            ? 'bg-secondary text-foreground border-primary font-semibold'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        )}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
                        <span>{city.name}</span>
                      </button>
                    );
                  })}
                </div>
                {comparisonError && (
                  <p role="alert" className="text-xs text-destructive text-left pt-1">
                    {comparisonError}
                  </p>
                )}
              </div>

              {/* Cleanest vs Most Polluted Combined Strip */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="p-4 rounded-lg border border-border bg-muted/40 text-left space-y-1">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                    Cleanest Selected City
                  </span>
                  <div className="text-lg font-bold text-foreground">
                    {comparisonData.lowestAqiCity || 'N/A'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Station: {comparisonData.cleanestStation || 'N/A'}
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-border bg-muted/40 text-left space-y-1">
                  <span className="text-xs font-semibold text-destructive block">
                    Highest Exposure City
                  </span>
                  <div className="text-lg font-bold text-foreground">
                    {comparisonData.highestAqiCity || 'N/A'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Station: {comparisonData.mostPollutedStation || 'N/A'}
                  </div>
                </div>
              </div>

              {/* Relative Exposure Bars */}
              <div className="p-4 rounded-lg border border-border bg-card space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                  <span>Relative AQI Exposure (0–500 Scale)</span>
                  <span className="text-xs text-muted-foreground font-normal">CPCB Standard</span>
                </div>
                <div className="space-y-3">
                  {comparisonData.locations.map((loc) => {
                    const cat = loc.aqi !== null ? getAqiCategory(loc.aqi) : null;
                    const badgeVariant = (cat ? getAqiBadgeVariant(cat.key) : 'outline') as BadgeProps['variant'];
                    const pct = Math.min(100, Math.max(4, ((loc.aqi ?? 0) / 500) * 100));
                    return (
                      <div key={loc.city} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">{loc.city}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold tabular-nums">{formatAqiValue(loc.aqi)}</span>
                            {cat && (
                              <Badge variant={badgeVariant} className="text-[11px] font-semibold">
                                {cat.label}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: cat?.color || 'hsl(var(--primary))',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Stacked Comparison Cards (< md) */}
              <div className="space-y-3 md:hidden">
                {comparisonData.locations.map((loc) => {
                  const cat = loc.aqi !== null ? getAqiCategory(loc.aqi) : null;
                  const badgeVariant = (cat ? getAqiBadgeVariant(cat.key) : 'outline') as BadgeProps['variant'];
                  return (
                    <div key={`mob-${loc.city}`} className="rounded-lg border border-border bg-card p-4 space-y-3 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-foreground">{loc.city}</div>
                          <div className="text-xs text-muted-foreground">{loc.stationName}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-lg font-mono font-bold">{formatAqiValue(loc.aqi)}</span>
                          {cat && (
                            <Badge variant={badgeVariant} className="text-xs">
                              {cat.label}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-xs">
                        <div>
                          <span className="text-muted-foreground block">Dominant</span>
                          <span className="font-semibold">{loc.dominantPollutant || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">PM2.5</span>
                          <span className="font-mono font-medium">{loc.pm25 !== null ? `${loc.pm25} µg/m³` : '—'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">PM10</span>
                          <span className="font-mono font-medium">{loc.pm10 !== null ? `${loc.pm10} µg/m³` : '—'}</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{loc.healthAdvisory}</p>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Multi-Column Comparison Table (>= md) */}
              <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted text-muted-foreground font-semibold border-b border-border">
                    <tr>
                      <th className="p-3">City</th>
                      <th className="p-3">Monitoring Station</th>
                      <th className="p-3 text-center">Current AQI</th>
                      <th className="p-3 text-center">Category</th>
                      <th className="p-3 text-center">Dominant</th>
                      <th className="p-3 text-center">PM2.5 (µg/m³)</th>
                      <th className="p-3 text-center">PM10 (µg/m³)</th>
                      <th className="p-3">Advisory</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {comparisonData.locations.map((loc) => {
                      const cat = loc.aqi !== null ? getAqiCategory(loc.aqi) : null;
                      const badgeVariant = (cat ? getAqiBadgeVariant(cat.key) : 'outline') as BadgeProps['variant'];
                      return (
                        <tr key={loc.city} className="hover:bg-muted/40">
                          <td className="p-3 font-semibold text-foreground">{loc.city}</td>
                          <td className="p-3 text-muted-foreground">{loc.stationName}</td>
                          <td className="p-3 text-center font-mono font-bold text-sm tabular-nums">
                            {formatAqiValue(loc.aqi)}
                          </td>
                          <td className="p-3 text-center">
                            {cat ? (
                              <Badge variant={badgeVariant} className="text-xs font-semibold">
                                {cat.label}
                              </Badge>
                            ) : (
                              'N/A'
                            )}
                          </td>
                          <td className="p-3 text-center uppercase font-medium">
                            {loc.dominantPollutant || 'N/A'}
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            {loc.pm25 !== null ? loc.pm25 : '—'}
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            {loc.pm10 !== null ? loc.pm10 : '—'}
                          </td>
                          <td className="p-3 text-muted-foreground max-w-xs truncate">
                            {loc.healthAdvisory}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Attribution note */}
              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border text-left">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  All AQI and sub-index values follow the CPCB National Air Quality Index methodology and attribute readings to verified monitoring stations.
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
