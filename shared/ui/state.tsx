'use client';
/**
 * Канонические состояния экранов (DS §18, UX-законы ошибок).
 *
 * <EmptyState> — приглашение к действию: иконка 48 hint → ценность → CTA.
 *                Тон без грусти; empty = вторая точка продажи.
 * <ErrorState> — ошибка с обязательным следующим действием
 *                (тупиковых экранов в продукте ноль).
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { FadeRise } from '../motion/components';

interface StateBaseProps {
  icon?: React.ReactNode;
  title: string;
  /** Строка ценности/объяснения. */
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

function StateBase({ icon, title, description, action, tone }: StateBaseProps & { tone: 'empty' | 'error' }) {
  return (
    <FadeRise className="flex flex-col items-center px-6 py-10 text-center">
      {icon && (
        <span className={cn('mb-4 grid size-12 place-items-center', tone === 'error' ? 'text-error' : 'text-hint')}>
          {icon}
        </span>
      )}
      <h3 className="text-body font-semibold text-primary">{title}</h3>
      {description && <p className="mt-1 max-w-[280px] text-footnote text-secondary">{description}</p>}
      {action && (
        <Button variant="secondary" className="mt-5 w-auto px-6" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </FadeRise>
  );
}

export function EmptyState(props: StateBaseProps) {
  return <StateBase {...props} tone="empty" />;
}

export function ErrorState(props: StateBaseProps & { action: NonNullable<StateBaseProps['action']> }) {
  return <StateBase {...props} tone="error" />;
}
