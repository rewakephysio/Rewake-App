import React from 'react';
import { cn } from '../../lib/utils';

export type PillTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

const tones: Record<PillTone, string> = {
  brand: 'bg-primary-50 text-primary-800 border-primary-100',
  success: 'bg-success-50 text-success-700 border-success-700/15',
  warning: 'bg-warning-50 text-warning-700 border-warning-700/15',
  danger: 'bg-danger-50 text-danger-700 border-danger-600/20',
  neutral: 'bg-ink-50 text-ink-600 border-ink-100',
};

const dots: Record<PillTone, string> = {
  brand: 'bg-primary-500',
  success: 'bg-success-700',
  warning: 'bg-warning-400',
  danger: 'bg-danger-600',
  neutral: 'bg-ink-300',
};

interface PillProps {
  tone?: PillTone;
  dot?: boolean;
  pulse?: boolean;
  caps?: boolean;
  className?: string;
  children: React.ReactNode;
}

export default function Pill({ tone = 'brand', dot, pulse, caps = true, className, children }: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold whitespace-nowrap',
        caps && 'uppercase tracking-wider',
        tones[tone],
        className
      )}
    >
      {dot && <span className={cn('h-2 w-2 rounded-full', dots[tone], pulse && 'animate-pulse')} aria-hidden="true" />}
      {children}
    </span>
  );
}

export const bookingStatusTone: Record<string, PillTone> = {
  pending: 'warning',
  confirmed: 'brand',
  completed: 'success',
  cancelled: 'danger',
};
