'use client';

import * as React from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CloudSun,
  Copy,
  Layers,
  Loader2,
  MapPin,
  MoreHorizontal,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge, type BadgeProps } from '@/components/ui/badge';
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
import type {
  AiAssistantResponseDto,
  AiGroundingContext,
  ChatMessage,
} from '@/features/assistant/types';
import { formatAqiValue, getAqiCategory, getAqiBadgeVariant } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export interface AssistantChatProps {
  initialLocation: string;
  initialContext: AiGroundingContext;
  supportedCities: readonly string[];
  initialQuery?: string;
}

interface MessageItem extends ChatMessage {
  groundingContext?: AiGroundingContext;
  isFallback?: boolean;
  provider?: string;
  model?: string;
  suggestions?: string[];
}

const DEFAULT_QUESTIONS = [
  'What is the current air quality in this area?',
  'Why is the AQI at this level right now?',
  'Is it safe for outdoor exercise or running today?',
  'What is PM2.5 and why is it dangerous?',
  'How does the current weather affect pollution levels?',
  'What everyday precautions should I take today?',
];

export function AssistantChat({
  initialLocation,
  initialContext,
  supportedCities,
  initialQuery,
}: AssistantChatProps) {
  const [currentCity, setCurrentCity] = React.useState(initialLocation);
  const [activeContext, setActiveContext] = React.useState<AiGroundingContext>(initialContext);
  const [messages, setMessages] = React.useState<MessageItem[]>([
    {
      role: 'assistant',
      content: `Hello! I am your Urban Air Quality Assistant.\n\nAll answers are grounded in verified Central Pollution Control Board (CPCB) monitoring data for **${initialLocation}** (${initialContext.stationName}, AQI **${formatAqiValue(initialContext.aqi)}** — ${initialContext.categoryLabel}). Ask anything below.`,
      timestamp: new Date().toISOString(),
      groundingContext: initialContext,
      suggestions: [
        'Why is the air quality at this level today?',
        'Is it safe to run or exercise outdoors?',
        'What precautions should sensitive groups take?',
      ],
    },
  ]);
  const [inputMessage, setInputMessage] = React.useState(initialQuery || '');
  const [isLoading, setIsLoading] = React.useState(false);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [apiErrorMsg, setApiErrorMsg] = React.useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = React.useState<string | null>(null);
  const [inspectingContext, setInspectingContext] = React.useState<AiGroundingContext | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const initialQuerySubmittedRef = React.useRef(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  React.useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && inspectingContext) {
        setInspectingContext(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [inspectingContext]);

  const handleCityChange = async (city: string) => {
    setCurrentCity(city);
    setApiErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/air-quality/current?city=${encodeURIComponent(city)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const snapshot = json.data;
          setActiveContext((prev) => ({
            ...prev,
            location: snapshot.city,
            stationName: snapshot.station.name,
            stationCode: snapshot.station.stationCode,
            aqi: snapshot.aqi,
            category: snapshot.category,
            categoryLabel: snapshot.categoryLabel,
            dominantPollutant: snapshot.dominantPollutant,
            dominantPollutantName: snapshot.dominantPollutantName,
            measurementTimestamp: snapshot.measurementTimestamp,
            measurementStatus: snapshot.measurementStatus,
          }));
        }
      }
    } catch {
      setApiErrorMsg(`Unable to switch station context to ${city}. Previous context retained.`);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    if (isLoading) return;

    const rawText = textToSend !== undefined ? textToSend : inputMessage;
    const text = rawText.trim();

    if (!text) {
      setValidationError('Please enter a question about air quality before sending.');
      return;
    }

    if (text.length > 500) {
      setValidationError('Questions must be 500 characters or fewer.');
      return;
    }

    setValidationError(null);
    setApiErrorMsg(null);
    setLastFailedPrompt(null);
    if (textToSend === undefined) {
      setInputMessage('');
    }

    const userMsg: MessageItem = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);

    try {
      const history = nextMessages
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/v1/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          location: currentCity,
          stationCode: activeContext.stationCode,
          conversationHistory: history.slice(0, -1),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(
          errJson?.error?.message ||
            'The assistant could not process this request right now. Please try again shortly.'
        );
      }

      const json = await res.json();
      const responseData: AiAssistantResponseDto = json.data;

      const assistantMsg: MessageItem = {
        role: 'assistant',
        content: responseData.reply,
        timestamp: responseData.generatedAt,
        groundingContext: responseData.groundingContext,
        isFallback: responseData.isFallback,
        provider: responseData.provider,
        model: responseData.model,
        suggestions: responseData.suggestions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setActiveContext(responseData.groundingContext);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while connecting to the assistant. Please retry.';
      setApiErrorMsg(message);
      setLastFailedPrompt(text);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    if (initialQuery && !initialQuerySubmittedRef.current) {
      initialQuerySubmittedRef.current = true;
      void handleSendMessage(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleCopy = (content: string, id: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setApiErrorMsg(null);
    setValidationError(null);
    setLastFailedPrompt(null);
  };

  const aqiCat = activeContext.aqi !== null ? getAqiCategory(activeContext.aqi) : null;
  const aqiBadgeVariant = (aqiCat ? getAqiBadgeVariant(aqiCat.key) : 'outline') as BadgeProps['variant'];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Column */}
      <Card className="lg:col-span-8 flex flex-col h-[68vh] min-h-[460px] max-h-[680px]">
        {/* Chat Header Toolbar */}
        <CardHeader className="p-4 border-b border-border flex flex-row items-center justify-between gap-3 space-y-0">
          <div className="flex items-center gap-3 min-w-0 text-left">
            <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold flex flex-wrap items-center gap-2">
                <span>CPCB Grounded Assistant</span>
                {aqiCat && (
                  <Badge variant={aqiBadgeVariant} className="text-[11px]">
                    AQI {formatAqiValue(activeContext.aqi)} · {aqiCat.label}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="text-xs truncate mt-1">
                {activeContext.stationName}
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Location Switcher */}
            <Select value={currentCity} onValueChange={handleCityChange}>
              <SelectTrigger
                className="w-[130px] h-10 text-xs"
                aria-label="Select city for assistant context"
              >
                <MapPin className="h-3.5 w-3.5 mr-1 text-primary shrink-0" aria-hidden="true" />
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                {supportedCities.map((city) => (
                  <SelectItem key={city} value={city} className="text-xs">
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Overflow Menu ("...") for secondary chat controls */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0"
                  aria-label="Assistant conversation options"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Conversation
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setInspectingContext(activeContext)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Inspect Grounding Data</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleClearChat}
                  className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Clear Conversation</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        {/* Message Thread */}
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <EmptyState
                title="Conversation Cleared"
                description={`Ask any question about ${currentCity}'s air quality, pollutants, or precautions below.`}
                icon={Bot}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleSendMessage(`What is the current air quality in ${currentCity}?`)}
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Ask About Current AQI
                  </Button>
                }
              />
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const msgId = msg.id || `msg-${idx}`;

              return (
                <div
                  key={msgId}
                  className={cn('flex gap-3 max-w-[90%] sm:max-w-[85%]', isUser ? 'ml-auto flex-row-reverse' : 'mr-auto')}
                >
                  {/* Avatar */}
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold border border-border',
                      isUser ? 'bg-secondary text-secondary-foreground' : 'bg-card text-primary'
                    )}
                    aria-hidden="true"
                  >
                    {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>

                  {/* Message Body */}
                  <div className="space-y-2 text-left">
                    <div
                      className={cn(
                        'p-4 rounded-lg text-xs sm:text-sm leading-relaxed border',
                        isUser
                          ? 'bg-secondary text-secondary-foreground border-border'
                          : 'bg-card text-foreground border-border space-y-3'
                      )}
                    >
                      <div className="whitespace-pre-wrap font-sans">{msg.content}</div>

                      {!isUser && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                            <span>{msg.provider || 'CPCB Grounded Engine'}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            {msg.groundingContext && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setInspectingContext(msg.groundingContext!)}
                                className="h-8 px-2 text-xs text-primary"
                              >
                                <Layers className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                                <span>Inspect Data</span>
                              </Button>
                            )}

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopy(msg.content, msgId)}
                              className="h-8 px-2 text-xs"
                              aria-label="Copy response text"
                            >
                              {copiedId === msgId ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Suggestion Chips */}
                    {!isUser && msg.suggestions && msg.suggestions.length > 0 && idx === messages.length - 1 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => void handleSendMessage(sug)}
                            disabled={isLoading}
                            className="px-3 py-2 min-h-[36px] rounded-lg bg-muted hover:bg-accent border border-border text-xs text-foreground transition-colors text-left inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Sparkles className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                            <span>{sug}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-center gap-3 mr-auto max-w-[85%]">
              <div className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <div className="p-3 rounded-lg bg-muted border border-border flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" aria-hidden="true" />
                <span>Checking verified CPCB readings for {currentCity}...</span>
              </div>
            </div>
          )}

          {/* Actionable API Error Callout */}
          {apiErrorMsg && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-xs text-left"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{apiErrorMsg}</span>
              </div>
              {lastFailedPrompt && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSendMessage(lastFailedPrompt)}
                  className="h-9 min-h-[44px] sm:min-h-0 shrink-0 text-xs"
                >
                  Retry Request
                </Button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Form Bar with Accessible Label & Validation */}
        <CardFooter className="p-4 border-t border-border flex flex-col gap-2 bg-card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="flex w-full items-start gap-2"
            noValidate
          >
            <div className="flex-1 space-y-1 text-left">
              <Label htmlFor="assistant-question-input" className="sr-only">
                Ask an air quality question
              </Label>
              <Input
                id="assistant-question-input"
                value={inputMessage}
                onChange={(e) => {
                  setInputMessage(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={`Ask about ${currentCity} air quality, precautions, or weather...`}
                disabled={isLoading}
                className="text-sm h-11 sm:h-10"
                maxLength={500}
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'assistant-input-error' : 'assistant-input-help'}
              />
            </div>
            {/* Single Primary Brand-Filled Action */}
            <Button
              type="submit"
              variant="default"
              disabled={isLoading}
              className="h-11 sm:h-10 px-4 gap-2 shrink-0"
            >
              <span>Send Message</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between w-full gap-2 text-xs text-left">
            {validationError ? (
              <span id="assistant-input-error" role="alert" className="text-destructive font-medium">
                {validationError}
              </span>
            ) : (
              <span id="assistant-input-help" className="text-muted-foreground">
                Grounded in CPCB CAAQMS readings · Zero fabricated metrics
              </span>
            )}
            <span className="text-muted-foreground font-mono tabular-nums">
              {inputMessage.length}/500
            </span>
          </div>
        </CardFooter>
      </Card>

      {/* Side Context & Grounding Inspection Column */}
      <div className="lg:col-span-4 space-y-6">
        {/* Current Grounding Snapshot Card */}
        <Card>
          <CardHeader className="p-4 pb-3 space-y-1 text-left">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Verified Context</span>
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                {activeContext.measurementStatus}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Server-retrieved readings bound to every assistant reply.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 pt-0 space-y-4 text-xs text-left">
            <div className="p-3 rounded-lg bg-muted border border-border space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Station:</span>
                <span className="font-semibold text-foreground truncate max-w-[170px]">
                  {activeContext.stationName}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Official AQI:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-foreground tabular-nums">
                    {formatAqiValue(activeContext.aqi)}
                  </span>
                  {aqiCat && (
                    <Badge variant={aqiBadgeVariant} className="text-[11px]">
                      {aqiCat.label}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Primary Driver:</span>
                <span className="font-semibold uppercase text-foreground">
                  {activeContext.dominantPollutantName || activeContext.dominantPollutant || 'N/A'}
                </span>
              </div>
            </div>

            {activeContext.weather && (
              <div className="p-3 rounded-lg bg-muted border border-border space-y-2">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <CloudSun className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Weather</span>
                  </span>
                  <span className="text-foreground font-medium">{activeContext.weather.condition}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-xs text-muted-foreground">
                  <div>Temp: {activeContext.weather.temperature}°C</div>
                  <div>Humidity: {activeContext.weather.humidity}%</div>
                  <div>Wind: {activeContext.weather.windSpeed} km/h</div>
                  <div>Inversion: {activeContext.weather.inversionRisk}</div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="font-medium text-foreground text-xs">Active Pollutants:</div>
              <div className="divide-y divide-border border border-border rounded-lg overflow-hidden font-mono text-xs">
                {activeContext.pollutants.slice(0, 5).map((p) => (
                  <div key={p.pollutant} className="flex items-center justify-between p-2 bg-card">
                    <span className="font-sans font-medium text-foreground">{p.name}</span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-muted-foreground">
                        {p.concentration !== null ? `${p.concentration} ${p.unit}` : 'N/A'}
                      </span>
                      <span className="font-bold text-foreground">
                        {p.subIndex !== null ? `(${p.subIndex})` : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Common Questions Quick Palette */}
        <Card>
          <CardHeader className="p-4 pb-2 text-left">
            <CardTitle className="text-sm font-semibold">Common Questions</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-2 text-xs">
            {DEFAULT_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void handleSendMessage(q)}
                disabled={isLoading}
                className="w-full text-left p-3 min-h-[40px] rounded-lg hover:bg-muted transition-colors border border-border text-muted-foreground hover:text-foreground text-xs block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {q}
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Inspecting Context Accessible Dialog */}
      {inspectingContext && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="grounding-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <Card className="max-w-xl w-full max-h-[85vh] overflow-y-auto">
            <CardHeader className="p-4 border-b border-border flex flex-row items-center justify-between gap-2 text-left">
              <div className="space-y-1">
                <CardTitle id="grounding-modal-title" className="text-sm font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Verified Server Data</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Exact observation context supplied to the assistant.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setInspectingContext(null)}
                className="h-9 min-h-[40px] px-3"
              >
                Close
              </Button>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs font-mono text-left">
              <div className="p-3 rounded-lg bg-muted border border-border space-y-1">
                <div><strong>Location:</strong> {inspectingContext.location}</div>
                <div><strong>Station:</strong> {inspectingContext.stationName} ({inspectingContext.stationCode})</div>
                <div><strong>Official AQI:</strong> {inspectingContext.aqi} ({inspectingContext.categoryLabel})</div>
                <div><strong>Dominant:</strong> {inspectingContext.dominantPollutantName}</div>
                <div><strong>Timestamp:</strong> {inspectingContext.measurementTimestamp}</div>
                <div><strong>Source:</strong> {inspectingContext.sourceAttribution}</div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-foreground font-sans">Pollutant Sub-Indices:</div>
                <div className="border border-border rounded-lg divide-y divide-border">
                  {inspectingContext.pollutants.map((p) => (
                    <div key={p.pollutant} className="p-2 flex justify-between gap-2">
                      <span>{p.name}</span>
                      <span className="tabular-nums">
                        {p.concentration} {p.unit} → {p.subIndex} ({p.category})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {inspectingContext.weather && (
                <div className="space-y-2">
                  <div className="font-semibold text-foreground font-sans">Weather Parameters:</div>
                  <div className="p-3 rounded-lg bg-muted border border-border space-y-1">
                    <div>Temp: {inspectingContext.weather.temperature}°C | Humidity: {inspectingContext.weather.humidity}%</div>
                    <div>Wind: {inspectingContext.weather.windSpeed} km/h ({inspectingContext.weather.windDirection})</div>
                    <div>Inversion Risk: {inspectingContext.weather.inversionRisk} | Dispersion: {inspectingContext.weather.dispersionPotential}</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
