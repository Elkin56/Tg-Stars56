'use client';
/**
 * Avatar (DS: radius.full; размеры из UI Spec — 20/28/32/40/64).
 *
 * Фоллбэк — инициалы на детерминированном оттенке от имени
 * (одинаковый пользователь всегда одного цвета — узнаваемость в лентах).
 * Битая ссылка деградирует в фоллбэк молча.
 *
 * @example
 * <Avatar size={40} src={u.photo} name="Георгий" />
 */
import * as React from 'react';
import { cn } from '../lib/cn';

export interface AvatarProps {
  size?: 20 | 28 | 32 | 40 | 64;
  src?: string | null;
  /** Имя для инициалов и aria-label. */
  name: string;
  className?: string;
}

/** Детерминированный оттенок 0–359 от строки. */
function hue(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

const fontBySize: Record<NonNullable<AvatarProps['size']>, string> = {
  20: 'text-[9px]',
  28: 'text-[11px]',
  32: 'text-[12px]',
  40: 'text-footnote',
  64: 'text-title-m',
};

export function Avatar({ size = 32, src, name, className }: AvatarProps) {
  const [broken, setBroken] = React.useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-on-accent',
        fontBySize[size],
        className,
      )}
      style={{
        width: size,
        height: size,
        background: `hsl(${hue(name)} 45% 42%)`,
      }}
    >
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        initials || '★'
      )}
    </span>
  );
}
