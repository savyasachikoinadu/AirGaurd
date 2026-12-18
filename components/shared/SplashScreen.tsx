'use client';

import { useEffect, useState } from 'react';
import { Shield, Wind, Activity } from 'lucide-react';

interface SplashScreenProps {
  onComplete?: () => void;
}

const STATUS_STEPS = [
  'Initializing atmospheric telemetry...',
  'Syncing weather & pollutant streams...',
  'Preparing CPCB AQI intelligence...',
];

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setHidden(true);
      onComplete?.();
      return;
    }

    const t1 = setTimeout(() => setStepIdx(1), 500);
    const t2 = setTimeout(() => setStepIdx(2), 1050);
    const exitTimer = setTimeout(() => setExiting(true), 1650);
    const hideTimer = setTimeout(() => {
      setHidden(true);
      onComplete?.();
    }, 2150);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [onComplete]);

  if (hidden) return null;

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => {
      setHidden(true);
      onComplete?.();
    }, 250);
  };

  return (
    <div
      role="status"
      aria-label="Loading AI AirGuard"
      className={`fixed inset-0 z-[2000] flex items-center justify-center overflow-hidden px-4 transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundColor: '#f3f7fc',
        backgroundImage:
          'radial-gradient(at 20% 20%, rgba(14, 165, 233, 0.18) 0px, transparent 50%), radial-gradient(at 80% 25%, rgba(16, 185, 129, 0.16) 0px, transparent 48%), radial-gradient(at 50% 85%, rgba(56, 189, 248, 0.14) 0px, transparent 50%)',
      }}
    >
      {/* Floating atmospheric orbs */}
      <div className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl animate-float-orb" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl animate-float-orb" style={{ animationDelay: '1.5s' }} />

      {/* Subtle animated breeze lines */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 1200 600"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M-100 210 Q 300 150, 620 215 T 1300 195"
          fill="none"
          stroke="url(#airWave1)"
          strokeWidth="2"
          className="animate-air-drift"
        />
        <path
          d="M-120 340 Q 280 400, 640 330 T 1320 360"
          fill="none"
          stroke="url(#airWave2)"
          strokeWidth="2"
          className="animate-air-drift"
          style={{ animationDelay: '0.9s' }}
        />
        <defs>
          <linearGradient id="airWave1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0" />
            <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="airWave2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Center Glass Splash Card */}
      <div className="relative z-10 w-full max-w-sm rounded-3xl glass-card p-7 sm:p-8 text-center animate-fade-in">
        {/* Emblem with radar sensor pulse */}
        <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-sky-400/50 animate-radar-ping" />
          <span className="absolute inset-0 rounded-full border border-emerald-400/40 animate-radar-ping" style={{ animationDelay: '0.7s' }} />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-lg shadow-sky-500/25">
            <Shield className="h-8 w-8" />
          </div>
          <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-200/80 text-sky-600">
            <Wind className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-700 mb-3">
          <Activity className="h-3 w-3" />
          <span>ATMOSPHERIC INTELLIGENCE</span>
        </div>

        {/* Title */}
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          AI AirGuard
        </h1>
        <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-slate-500">
          Air Quality Prediction &amp; Early Warning
        </p>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500 animate-splash-fill" />
          </div>
          <p className="mt-2.5 text-xs font-medium text-slate-600 min-h-[18px] transition-opacity duration-200">
            {STATUS_STEPS[stepIdx]}
          </p>
        </div>

        {/* Subtle Skip */}
        <button
          type="button"
          onClick={handleSkip}
          className="mt-4 text-[11px] font-medium text-slate-400 hover:text-slate-700 transition-colors"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}
