import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Wind,
  ShieldCheck,
  Activity,
  Cpu,
  MapPin,
  ArrowRight,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Footer } from '@/components/layout/footer';
import { RotatingCardsCarousel } from '@/components/home/rotating-cards-carousel';
import { CursorGrid } from '@/components/ui/cursor-grid';
import { GhostType } from '@/components/ui/ghost-type';
import { AQI_CATEGORIES } from '@/lib/constants';
import { getAqiBadgeVariant } from '@/lib/formatters';

export const metadata: Metadata = {
  title: 'Urban Air Quality Assistant — Environmental Intelligence for India',
  description:
    'Real-time CPCB air quality monitoring, evidence-based health guidance, and AI-powered environmental insights for Indian cities.',
};

const CPCB_CATEGORY_DESCRIPTIONS: Record<string, string> = {
  GOOD: 'Minimal health impact; air quality is clean and poses little to no risk.',
  SATISFACTORY: 'May cause minor breathing discomfort to sensitive individuals on prolonged exposure.',
  MODERATELY_POLLUTED: 'Breathing discomfort to people with lung disease, asthma, children, and older adults.',
  POOR: 'Breathing discomfort to most people on prolonged exposure; high risk for sensitive groups.',
  VERY_POOR: 'May cause respiratory illness on prolonged exposure; pronounced symptoms in cardiac and lung patients.',
  SEVERE: 'Affects healthy people and severely impacts individuals with existing respiratory illnesses.',
};

const FEATURED_METROS = [
  { city: 'Delhi', state: 'Delhi NCR', sampleAqi: 284, category: 'POOR', dominant: 'PM2.5' },
  { city: 'Mumbai', state: 'Maharashtra', sampleAqi: 118, category: 'MODERATELY_POLLUTED', dominant: 'PM10' },
  { city: 'Bengaluru', state: 'Karnataka', sampleAqi: 48, category: 'GOOD', dominant: 'PM2.5' },
  { city: 'Kolkata', state: 'West Bengal', sampleAqi: 182, category: 'MODERATELY_POLLUTED', dominant: 'PM2.5' },
  { city: 'Chennai', state: 'Tamil Nadu', sampleAqi: 74, category: 'SATISFACTORY', dominant: 'PM10' },
  { city: 'Hyderabad', state: 'Telangana', sampleAqi: 92, category: 'SATISFACTORY', dominant: 'PM2.5' },
  { city: 'Lucknow', state: 'Uttar Pradesh', sampleAqi: 245, category: 'POOR', dominant: 'PM2.5' },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 border border-border">
              <Wind className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-foreground block">
                AirQ Assistant
              </span>
              <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium block">
                CPCB Environmental Intelligence
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/dashboard" className="text-foreground hover:text-primary transition-colors">
              Dashboard
            </Link>
            <Link href="/locations" className="hover:text-foreground transition-colors">
              Locations
            </Link>
            <Link href="/history" className="hover:text-foreground transition-colors">
              History
            </Link>
            <Link href="/assistant" className="hover:text-foreground transition-colors">
              AI Assistant
            </Link>
            <Link href="/methodology" className="hover:text-foreground transition-colors">
              Methodology
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button asChild variant="outline" size="default" className="hidden sm:inline-flex gap-2">
              <Link href="/dashboard">
                <span>Open App</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section with Interactive CursorGrid Canvas */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border bg-card">
          <CursorGrid
            cellSize={54}
            radius={150}
            holdTime={400}
            fadeDuration={800}
            gridStyle="lines"
            clickPulse={true}
            className="py-12 px-4 sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-[1200px] py-8 text-center space-y-6">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight min-h-[5.5rem] sm:min-h-[6.5rem] flex items-center justify-center">
                <GhostType
                  text="Understand the Air You Breathe."
                  completions={[
                    ' Make Informed Decisions.',
                    " Protect Your Family's Health.",
                    ' Track Real-Time Pollution.',
                    ' Stay Ahead of Smog Waves.',
                    ' Act on Official CPCB Data.',
                  ]}
                  streamSpeed={40}
                  thinkDelay={500}
                  acceptDelay={800}
                  holdDelay={2800}
                  deleteSpeed={20}
                  ghostOpacity={0.4}
                  caret={true}
                  hint={false}
                  prefixClassName="text-foreground"
                  completionClassName="text-primary"
                  ghostClassName="text-primary/50 italic"
                />
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Transforming technical CPCB environmental measurements into accessible, evidence-based intelligence
                for citizens, outdoor workers, and sensitive individuals across India.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Button asChild size="lg" className="w-full sm:w-auto min-h-[44px] gap-2 px-6">
                  <Link href="/dashboard">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    <span>Open Live Dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full sm:w-auto min-h-[44px] px-6">
                  <Link href="/methodology">
                    <span>Read AQI Methodology</span>
                  </Link>
                </Button>
              </div>
            </div>
          </CursorGrid>
        </section>

        {/* Featured Metros Live Preview Grid */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1 text-left">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Monitored Metros Overview
              </h2>
              <p className="text-sm text-muted-foreground">
                Current snapshot across major Indian urban monitoring stations.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>View all stations</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_METROS.map((metro) => {
              const categoryData = AQI_CATEGORIES[metro.category as keyof typeof AQI_CATEGORIES];
              const badgeVariant = getAqiBadgeVariant(metro.category) as BadgeProps['variant'];
              return (
                <Link
                  key={metro.city}
                  href={`/dashboard?city=${encodeURIComponent(metro.city)}`}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                >
                  <Card className="h-full interactive-hover">
                    <CardHeader className="p-4 pb-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-base font-bold group-hover:text-primary transition-colors">
                          {metro.city}
                        </CardTitle>
                        <Badge variant={badgeVariant} className="text-xs font-semibold shrink-0">
                          {categoryData?.label}
                        </Badge>
                      </div>
                      <CardDescription className="flex items-center gap-1 text-xs">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{metro.state}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <div className="flex items-baseline justify-between pt-2 border-t border-border">
                        <div>
                          <span className="text-3xl font-extrabold tabular-nums text-foreground">
                            {metro.sampleAqi}
                          </span>
                          <span className="ml-1 text-xs text-muted-foreground">AQI</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Primary: <strong className="text-foreground">{metro.dominant}</strong>
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3D Rotating Cards Carousel */}
        <RotatingCardsCarousel />

        {/* Core Capabilities Section */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 bg-muted/40 border-y border-border">
          <div className="max-w-[1200px] mx-auto space-y-8">
            <div className="max-w-2xl space-y-2 text-left">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Environmental Intelligence System
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Answering three essential questions: what is happening with air quality, why it is changing, and what practical precautions you can consider.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-card">
                <CardHeader className="p-6 pb-3 space-y-2">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">Deterministic CPCB Engine</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    Linear piecewise interpolation adhering to National AQI breakpoints across 8 criteria pollutants.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>3-pollutant data sufficiency validation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Mandatory particulate rule (PM2.5/PM10)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Highest sub-index dominant attribution</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card">
                <CardHeader className="p-6 pb-3 space-y-2">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">Targeted Guidance</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    Non-medical, evidence-based precautions tailored to citizens, sensitive groups, and outdoor workers.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>General citizens & daily commuters</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Children, elderly & sensitive groups</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Runners, cyclists & outdoor workers</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card">
                <CardHeader className="p-6 pb-3 space-y-2">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Cpu className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">Grounded AI Assistant</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    Server-grounded AI explanations bound strictly to verified monitoring observations.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Multi-provider data fallback architecture</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Zero fabricated sensor readings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Graceful deterministic fallback engine</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CPCB Scale Reference Table */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto space-y-6">
          <div className="max-w-2xl space-y-2 text-left">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Official CPCB Air Quality Scale
            </h2>
            <p className="text-sm text-muted-foreground">
              Six standard categories designated by the Central Pollution Control Board of India.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(AQI_CATEGORIES).map(([key, category]) => {
              const description = CPCB_CATEGORY_DESCRIPTIONS[key] ?? 'Standard environmental category.';
              const badgeVariant = getAqiBadgeVariant(key) as BadgeProps['variant'];
              return (
                <div
                  key={key}
                  className="rounded-lg border border-border bg-card p-4 space-y-2"
                  style={{ borderLeftWidth: '4px', borderLeftColor: category.color }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badgeVariant} className="text-xs font-semibold">
                      {category.label}
                    </Badge>
                    <span className="text-xs font-mono font-medium text-muted-foreground tabular-nums">
                      {category.min} – {category.max}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed text-left">
                    {description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Expanded Modern Footer with Watermark */}
      <Footer />
    </div>
  );
}
