'use client';
/**
 * Charts (DS §14, Motion §10) — лёгкий SVG-примитив вместо чартинг-библиотеки
 * (Arch §14: один линейный график не оправдывает 90KB recharts).
 *
 * <Sparkline> — мини-график Главной: статичен, без осей и интеракций.
 * <LineChart> — график Рынка: stroke-reveal при первом построении,
 *   морфинг линии при смене данных (path d интерполируется браузером
 *   через CSS transition — точки ресемплируются в фикс. количество),
 *   скраббинг 1:1 без лага, haptic по точкам (троттлинг 50мс),
 *   тултип-пилюля с tabular-значением.
 *
 * Один ряд = один цвет (currentColor) — многоцветных чартов нет.
 */
import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease } from '../motion/tokens';

/* ---------- общая геометрия (не дублируется между компонентами) ---- */

const SAMPLES = 60; // фикс. число точек → морфинг path работает всегда

function resample(data: number[], n: number): number[] {
  if (data.length === 0) return Array(n).fill(0);
  if (data.length === 1) return Array(n).fill(data[0]);
  return Array.from({ length: n }, (_, i) => {
    const pos = (i / (n - 1)) * (data.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const t = pos - lo;
    return data[lo] * (1 - t) + data[hi] * t;
  });
}

function toPath(values: number[], w: number, h: number, pad: number): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => (i / (values.length - 1)) * w;
  const y = (v: number) => pad + (1 - (v - min) / span) * (h - pad * 2);
  return values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const values = React.useMemo(() => resample(data, 40), [data]);
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className={cn('h-7 w-full text-accent-60', className)} aria-hidden>
      <path d={toPath(values, 100, 28, 2)} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* LineChart                                                           */
/* ------------------------------------------------------------------ */

export interface ChartPoint {
  t: number; // unix ms
  v: number;
}

export interface LineChartProps {
  points: ChartPoint[];
  height?: number;
  /** Форматирование значения тултипа (единая точка — lib/format снаружи). */
  formatValue: (v: number) => string;
  formatTime?: (t: number) => string;
  className?: string;
}

export function LineChart({
  points,
  height = 180,
  formatValue,
  formatTime = (t) => new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
  className,
}: LineChartProps) {
  const reduced = useReducedMotion();
  const W = 100; // viewBox-единицы; рендер растягивается
  const values = React.useMemo(() => resample(points.map((p) => p.v), SAMPLES), [points]);
  const d = React.useMemo(() => toPath(values, W, height, 8), [values, height]);

  const [scrub, setScrub] = React.useState<number | null>(null); // индекс SAMPLES
  const lastHaptic = React.useRef(0);
  const ref = React.useRef<SVGSVGElement>(null);
  const firstDraw = React.useRef(true);
  React.useEffect(() => {
    firstDraw.current = false;
  }, []);

  const handleScrub = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const idx = Math.round(((clientX - rect.left) / rect.width) * (SAMPLES - 1));
    const clamped = Math.max(0, Math.min(SAMPLES - 1, idx));
    setScrub((prev) => {
      if (prev !== clamped && Date.now() - lastHaptic.current > 50) {
        lastHaptic.current = Date.now();
        haptic.select(); // Motion §10
      }
      return clamped;
    });
  };

  const scrubPoint =
    scrub != null && points.length > 0
      ? points[Math.round((scrub / (SAMPLES - 1)) * (points.length - 1))]
      : null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const scrubX = scrub != null ? (scrub / (SAMPLES - 1)) * W : 0;
  const scrubY = scrub != null ? 8 + (1 - (values[scrub] - min) / span) * (height - 16) : 0;

  return (
    <div className={cn('relative select-none', className)}>
      {/* Тултип-пилюля: значение меняется мгновенно (Motion §10) */}
      {scrubPoint && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: dur.fast, ease: ease.out }}
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 rounded-full bg-surface px-2.5 py-1 shadow-overlay border border-separator"
          style={{ left: `${(scrubX / W) * 100}%` }}
          aria-hidden
        >
          <span className="text-footnote font-semibold text-loud tabular">{formatValue(scrubPoint.v)}</span>
          <span className="ml-1.5 text-caption text-hint tabular">{formatTime(scrubPoint.t)}</span>
        </motion.div>
      )}

      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        style={{ height }}
        className="w-full touch-none text-accent"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleScrub(e.clientX);
        }}
        onPointerMove={(e) => e.buttons > 0 && handleScrub(e.clientX)}
        onPointerUp={() => setScrub(null)}
        onPointerCancel={() => setScrub(null)}
        role="img"
        aria-label="График курса"
      >
        {/* Горизонтальная сетка: только 3 линии, separator @50% (DS §14) */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={height * f} y2={height * f} stroke="var(--separator)" strokeWidth="0.5" opacity="0.5" />
        ))}

        {/* Линия: stroke-reveal один раз; далее морфинг d через transition */}
        <motion.path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={
            firstDraw.current
              ? { duration: dur.slow, ease: ease.out }
              : { duration: 0 }
          }
          style={{ transition: reduced ? undefined : `d ${dur.gentle}s cubic-bezier(0.4,0,0.2,1)` }}
        />

        {/* Курсор скраббинга: 1:1 за пальцем, без сглаживания (Motion §10) */}
        {scrub != null && (
          <g>
            <line x1={scrubX} x2={scrubX} y1="0" y2={height} stroke="var(--text-hint)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
            <circle cx={scrubX} cy={scrubY} r="3" fill="currentColor" stroke="var(--bg-base)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>
    </div>
  );
}
