'use client';
/**
 * Inputs (DS §9, Motion §15).
 *
 * <TextField>   — базовое поле: лейбл всегда видим (плавающие запрещены),
 *                 инлайн-статус валидации, ошибка после расфокуса,
 *                 крестик очистки, shake при отвергнутом вводе.
 * <AmountInput> — денежный ввод: amount-типографика, tabular, ⭐-суффикс,
 *                 разделитель прорастает от центра при фокусе.
 *
 * Оба целиком неуправляемы по анимациям — вся пластика внутри.
 *
 * @example
 * <TextField label="Получатель" placeholder="@username"
 *   status={checking ? 'loading' : found ? 'success' : undefined}
 *   error={notFound ? 'Не находим @username в Telegram' : undefined} />
 *
 * <AmountInput value={stars} onValueChange={setStars} max={5000}
 *   hint={<>Итого: <b>1 240 ₽</b></>} />
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { Spinner } from './loading';

/* ------------------------------------------------------------------ */
/* TextField                                                           */
/* ------------------------------------------------------------------ */

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  /** Инлайн-статус справа в поле. */
  status?: 'loading' | 'success';
  /** Текст ошибки под полем; включает error-стиль. */
  error?: string;
  /** Слот действия справа (например, кнопка «Вставить»). */
  trailing?: React.ReactNode;
  onClear?: () => void;
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, status, error, trailing, onClear, className, id, value, onFocus, onBlur, ...rest },
  ref,
) {
  const reactId = React.useId();
  const inputId = id ?? reactId;
  const [touched, setTouched] = React.useState(false);
  const [shaking, setShaking] = React.useState(false);
  const showError = Boolean(error) && touched;

  /* Shake — один раз на появление ошибки (Motion §15.4) */
  const prevError = React.useRef(error);
  React.useEffect(() => {
    if (error && !prevError.current && touched) {
      setShaking(true);
      haptic.error();
      const t = setTimeout(() => setShaking(false), 300);
      return () => clearTimeout(t);
    }
    prevError.current = error;
  }, [error, touched]);

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-2 block text-footnote text-secondary">
        {label}
      </label>
      <div
        className={cn(
          'flex h-[50px] items-center gap-2 rounded-m bg-bg-secondary px-3',
          'border transition-colors duration-fast ease-out',
          showError ? 'border-error' : 'border-transparent focus-within:border-accent',
          shaking && 'animate-shake motion-reduce:animate-none',
        )}
      >
        <input
          ref={ref}
          id={inputId}
          value={value}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? `${inputId}-err` : undefined}
          className="min-w-0 flex-1 bg-transparent text-body text-primary outline-none placeholder:text-hint"
          onFocus={(e) => onFocus?.(e)}
          onBlur={(e) => {
            setTouched(true);
            onBlur?.(e);
          }}
          {...rest}
        />
        {status === 'loading' && <Spinner size={16} />}
        {status === 'success' && (
          <svg width="16" height="16" viewBox="0 0 16 16" className="text-success" aria-label="Проверено">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {onClear && Boolean(value) && (
          <button
            type="button"
            aria-label="Очистить"
            /* Тап-зона 44pt при визуальных 16 (DS §19) */
            className="-m-3.5 grid size-11 place-items-center text-hint transition-colors duration-fast hover:text-secondary"
            onClick={() => {
              haptic.tap();
              onClear();
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16">
              <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.3" />
              <path d="M5.5 5.5l5 5m0-5l-5 5" stroke="var(--bg-base)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {trailing}
      </div>
      {showError && (
        <p id={`${inputId}-err`} role="alert" className="mt-1.5 text-footnote text-error">
          {error}
        </p>
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* AmountInput                                                         */
/* ------------------------------------------------------------------ */

export interface AmountInputProps {
  value: number | null;
  onValueChange: (v: number | null) => void;
  /** Лимиты уровня; выход за max — warning-строка, не error после действия. */
  min?: number;
  max?: number;
  /** Строка пересчёта под полем («Итого: 1 240 ₽»). */
  hint?: React.ReactNode;
  /** Сообщение лимита (со ссылкой «Повысить»). */
  limitHint?: React.ReactNode;
  autoFocus?: boolean;
  className?: string;
}

export function AmountInput({
  value,
  onValueChange,
  min = 1,
  max,
  hint,
  limitHint,
  autoFocus,
  className,
}: AmountInputProps) {
  const overLimit = value != null && max != null && value > max;
  const id = React.useId();

  return (
    <div className={className}>
      <div className="relative flex items-baseline gap-1">
        <input
          id={id}
          autoFocus={autoFocus}
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0"
          aria-label="Количество Stars"
          aria-invalid={overLimit || undefined}
          value={value ?? ''}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            onValueChange(digits === '' ? null : Math.min(Number(digits), 9_999_999));
          }}
          className={cn(
            'peer w-full bg-transparent text-amount-xl text-loud tabular outline-none',
            'compact:text-amount-l placeholder:text-hint',
          )}
        />
        <span aria-hidden className="text-[24px] leading-none text-star">★</span>
        {/* Разделитель: прорастает от центра при фокусе (Motion §15.1) */}
        <span aria-hidden className="absolute -bottom-2 left-0 right-0 h-px bg-separator" />
        <span
          aria-hidden
          className={cn(
            'absolute -bottom-2 left-1/2 h-px -translate-x-1/2 bg-accent',
            'w-0 transition-all duration-base ease-out peer-focus:w-full',
            overLimit && 'bg-warning peer-focus:w-full w-full',
          )}
        />
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        {overLimit && limitHint ? (
          <p className="text-footnote text-warning" role="status">{limitHint}</p>
        ) : (
          hint && <p className="text-body text-primary tabular">{hint}</p>
        )}
      </div>
      {value != null && value < min && (
        <p className="mt-1 text-footnote text-hint">Минимум — {min} ★</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PresetChips — пресеты количества (DS §9 segmented-семейство)        */
/* ------------------------------------------------------------------ */

export interface PresetChipsProps {
  options: readonly number[];
  value: number | null;
  onSelect: (v: number) => void;
  format?: (v: number) => string;
  className?: string;
}

/** Радио-чипы пресетов; свободный ввод снаружи сбрасывает value → null. */
export function PresetChips({ options, value, onSelect, format = String, className }: PresetChipsProps) {
  return (
    <div role="radiogroup" aria-label="Быстрый выбор количества" className={cn('grid grid-cols-4 gap-2 compact:grid-cols-2', className)}>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              haptic.select();
              onSelect(opt);
            }}
            className={cn(
              'h-9 rounded-s text-footnote tabular transition-all duration-fast ease-out',
              'outline-none focus-visible:ring-2 focus-visible:ring-accent',
              'active:scale-[0.96]',
              active
                ? 'bg-surface font-semibold text-primary shadow-card'
                : 'bg-bg-secondary text-secondary',
            )}
          >
            {format(opt)}
          </button>
        );
      })}
    </div>
  );
}
