/**
 * StarsHub Design System — публичная поверхность.
 * Импорт компонентов только отсюда (закон границ Arch §2.1).
 */

/* Утилиты */
export { cn } from '../lib/cn';
export * from '../lib/format';
export { haptic } from '../tma/haptics';

/* Motion */
export { dur, ease, exitOf, spring, sheetGesture, cascade } from '../motion/tokens';
export { FadeRise, Cascade, Pressable, usePressProps, CrossfadeValue } from '../motion/components';

/* Компоненты */
export { Button, type ButtonProps } from './button';
export { Badge, StatusPill, CounterBadge, type OrderStatus } from './badge';
export { Avatar, type AvatarProps } from './avatar';
export { TextField, AmountInput, PresetChips } from './input';
export { Card, Row, RowNav, ReceiptCard, MonoValue } from './card';
export { TrustMetrics, StatCard, type TrustMetricItem } from './stat-card';
export {
  StatusLine,
  TransactionRow,
  ActiveOrderCard,
  type StatusStep,
} from './history-card';
export { Sparkline, LineChart, type ChartPoint } from './chart';
export { TabBar, Segmented, type TabItem, type TabIconProps } from './navigation';
export { Sheet, type SheetProps } from './sheet';
export { confirm, ConfirmHost, type ConfirmOptions } from './modal';
export { toast, Toaster } from './toast';
export { Spinner, DeferredSpinner, BreathDot, TimerRing } from './loading';
export { Skeleton, SkeletonRow } from './skeleton';
export { EmptyState, ErrorState } from './state';

/* Дополнения прикладного слоя */
export { Toggle, type ToggleProps } from './toggle';
export { AccordionItem } from './accordion';
export * from './icons';
