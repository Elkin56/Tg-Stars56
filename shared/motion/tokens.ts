/**
 * Motion-токены (Motion Spec §1–2) — единственный источник чисел движения.
 * Magic numbers в transition={{...}} по компонентам запрещены lint-ом:
 * импортируй dur / ease / spring отсюда.
 */

/** Длительности, сек (Framer работает в секундах). */
export const dur = {
  instant: 0.08,
  fast: 0.12,
  base: 0.2,
  gentle: 0.32,
  slow: 0.6,
} as const;

/** Уход = 0.66 × входа (Motion §1). */
export const exitOf = (enter: number) => enter * 0.66;

/** Кривые Безье. */
export const ease = {
  out: [0.2, 0, 0, 1],
  inOut: [0.4, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
} as const;

/** Пружины (Motion §2.2). */
export const spring = {
  /** Щелчок без колебания: pressed-возврат, чипы, toggle. */
  snappy: { type: 'spring', stiffness: 380, damping: 30, mass: 1 } as const,
  /** Одно микроперелетание ~2%: докинг sheet, галочка Success. */
  settle: { type: 'spring', stiffness: 260, damping: 26, mass: 1 } as const,
  /** Мягкое прибытие: карточка верификации, Splash-звезда. */
  soft: { type: 'spring', stiffness: 170, damping: 22, mass: 1 } as const,
} as const;

/** Пороги жеста закрытия sheet (Motion §6). */
export const sheetGesture = {
  velocityClose: 500, // pt/s
  offsetCloseRatio: 0.35,
  rubberBandFrom: 0.3,
  rubberBandFactor: 0.55,
} as const;

/** Шаг каскада и его потолок (Motion §1). */
export const cascade = { step: 0.05, max: 5 } as const;
