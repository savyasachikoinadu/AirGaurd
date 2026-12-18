'use client';

import { useLayoutEffect, useRef, useState, useCallback, type ComponentType } from 'react';

export interface LiquidTabItem<T extends string = string> {
  id: T;
  label: string;
  mobileLabel?: string;
  icon?: ComponentType<{ className?: string }>;
  title?: string;
}

interface LiquidTabBarProps<T extends string = string> {
  items: LiquidTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  compact?: boolean;
}

export function LiquidTabBar<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className = '',
  buttonClassName = '',
  compact = false,
}: LiquidTabBarProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; top: number; width: number; height: number; ready: boolean }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });
  const [morphing, setMorphing] = useState(false);
  const morphTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevIdRef = useRef<T>(activeId);

  const measure = useCallback(() => {
    const activeBtn = btnRefs.current[activeId];
    if (!activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
      ready: true,
    });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
    if (prevIdRef.current !== activeId) {
      prevIdRef.current = activeId;
      setMorphing(true);
      if (morphTimerRef.current) clearTimeout(morphTimerRef.current);
      morphTimerRef.current = setTimeout(() => setMorphing(false), 260);
    }
  }, [activeId, measure, items.length]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    const activeBtn = btnRefs.current[activeId];
    const onResize = () => requestAnimationFrame(measure);
    window.addEventListener('resize', onResize);

    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', onResize);
    }

    const observer = new ResizeObserver(onResize);
    if (el) observer.observe(el);
    if (activeBtn) observer.observe(activeBtn);
    return () => {
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, [measure, activeId]);

  useLayoutEffect(() => {
    return () => {
      if (morphTimerRef.current) clearTimeout(morphTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative rounded-xl glass-subcard p-1 ${className}`}
    >
      {/* Sliding liquid glass indicator */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 z-0 rounded-lg liquid-pill ${
          morphing ? 'liquid-pill-morphing' : ''
        }`}
        style={{
          width: indicator.width,
          height: indicator.height,
          opacity: indicator.ready ? 1 : 0,
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0) ${
            morphing ? 'scaleX(1.05) scaleY(0.94)' : 'scaleX(1) scaleY(1)'
          }`,
        }}
      >
        {/* Top liquid specular sheen */}
        <span className="absolute inset-x-2 top-0.5 h-[35%] rounded-full bg-white/30 blur-[0.5px]" />
      </span>

      {items.map((item) => {
        const isActive = item.id === activeId;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            ref={(node) => {
              btnRefs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            title={item.title || item.label}
            onClick={() => onChange(item.id)}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors duration-200 select-none ${
              compact ? 'px-2.5 py-1 text-xs min-h-[28px]' : 'px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-[13px]'
            } ${
              isActive
                ? 'text-white'
                : 'text-slate-600 hover:text-slate-900'
            } ${buttonClassName}`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 flex-shrink-0" />}
            {item.mobileLabel ? (
              <>
                <span className="sm:hidden">{item.mobileLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </>
            ) : (
              <span>{item.label}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
