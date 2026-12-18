'use client';

import { useState, useRef, useEffect } from 'react';
import { Shield, Sparkles, X, Send, Loader2, Bot } from 'lucide-react';
import type { AirQualitySummary, ForecastPoint, LocationDef, UserMode, DataMode } from '@/lib/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AirGuardChatbotProps {
  location: LocationDef;
  summary: AirQualitySummary | null;
  forecast: ForecastPoint[];
  mode: DataMode;
  userMode: UserMode;
  alertCount: number;
}

const QUICK_PROMPTS = [
  'Is it safe to exercise?',
  'Best outdoor window?',
  'Why is AQI this level?',
  'Mask & health tips',
];

export function AirGuardChatbot({
  location,
  summary,
  forecast,
  mode,
  userMode,
  alertCount,
}: AirGuardChatbotProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentAqi = summary?.aqi ?? forecast[0]?.aqi ?? 0;
  const currentCat = summary?.category ?? forecast[0]?.aqiCategory ?? 'Unknown';

  // Seed / update initial welcome message when there are no user messages yet
  useEffect(() => {
    setMessages((prev) => {
      const hasUserMessage = prev.some((m) => m.role === 'user');
      if (hasUserMessage) return prev;
      return [
        {
          id: 'welcome',
          role: 'assistant',
          text: `Hi! I'm AirGuard AI. ${location.city} is currently at AQI ${currentAqi} (${currentCat}). Ask me anything about outdoor safety, forecast trends, or pollutants.`,
        },
      ];
    });
  }, [location.city, currentAqi, currentCat]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          context: {
            city: location.city,
            country: location.country,
            mode,
            userMode,
            aqi: summary?.aqi,
            category: summary?.category,
            dominantPollutant: summary?.dominantPollutant,
            pollutants: summary?.pollutants,
            weather: summary?.weather,
            forecast,
            alertCount,
          },
        }),
      });

      const data = await res.json();
      const replyText =
        typeof data?.reply === 'string' && data.reply.trim()
          ? data.reply
          : `Right now in ${location.city}, AQI is ${currentAqi} (${currentCat}). Please try asking again in a moment.`;

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: replyText },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now()}`,
          role: 'assistant',
          text: `Unable to reach the assistant right now. Current ${location.city} AQI is ${currentAqi} (${currentCat}).`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-[1200] flex flex-col items-end gap-3">
      {/* Chat popover */}
      {open && (
        <section
          aria-label="AirGuard AI Assistant"
          className="w-[calc(100vw-24px)] max-w-[380px] h-[min(70vh,480px)] rounded-2xl glass-card flex flex-col overflow-hidden shadow-2xl animate-liquid-panel"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/70 bg-white/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-sm">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-display text-sm font-bold text-slate-900 truncate">AirGuard AI</h4>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                    <Sparkles className="h-2.5 w-2.5" />
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {location.city} · AQI {currentAqi} ({currentCat})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-sky-500 to-cyan-600 text-white shadow-sm rounded-br-sm'
                      : 'glass-subcard text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="glass-subcard rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-3.5 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="flex-shrink-0 rounded-full glass-subcard px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-white/90 hover:text-sky-700 transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 px-3 py-2.5 border-t border-slate-200/70 bg-white/60"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${location.city} air...`}
              aria-label="Ask AirGuard AI"
              className="flex-1 rounded-xl glass-subcard px-3 py-2 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-cyan-600 text-white shadow-sm hover:brightness-105 disabled:opacity-45 transition-all"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating rounded logo trigger button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AirGuard AI Assistant' : 'Open AirGuard AI Assistant'}
        aria-expanded={open}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-cyan-500 to-emerald-500 text-white shadow-[0_10px_28px_rgba(14,165,233,0.42)] ring-2 ring-white/80 hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <span className="pointer-events-none absolute inset-0 rounded-full bg-sky-400/30 animate-ping opacity-40 group-hover:opacity-0" />
        {open ? (
          <X className="relative h-6 w-6 transition-transform duration-200" />
        ) : (
          <div className="relative flex items-center justify-center">
            <Shield className="h-6 w-6" />
            <Sparkles className="absolute -top-1.5 -right-2 h-3.5 w-3.5 text-amber-200 drop-shadow" />
          </div>
        )}
      </button>
    </div>
  );
}
