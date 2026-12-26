import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* ---------- MagicCard / SpotlightCard ---------- */
interface MagicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  beam?: boolean;
  interactive?: boolean;
  children: React.ReactNode;
}

export const MagicCard: React.FC<MagicCardProps> = ({
  beam = false,
  interactive = true,
  className = '',
  children,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className={`relative overflow-hidden surface-card ${
        interactive ? 'surface-card-interactive' : ''
      } ${beam ? 'border-beam-ring' : ''} ${className}`}
      {...rest}
    >
      {interactive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, var(--spotlight-color), transparent 72%)`,
          }}
        />
      )}
      <div className="relative z-[1]">{children}</div>
    </div>
  );
};

/* ---------- ShimmerButton ---------- */
interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const ShimmerButton: React.FC<ShimmerButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-5 py-3 text-sm rounded-xl gap-2',
  }[size];

  const styles = {
    primary:
      'relative overflow-hidden animate-shimmer bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white font-semibold shadow-lg shadow-violet-500/20 hover:brightness-110 active:scale-[0.98]',
    secondary:
      'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-violet-500/45 font-medium active:scale-[0.98]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] font-medium',
    danger:
      'bg-red-500/10 text-red-400 border border-red-500/25 hover:bg-red-500/20 font-medium',
  }[variant];

  return (
    <button
      className={`inline-flex items-center justify-center transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none cursor-pointer touch-manipulation ${sizes} ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

/* ---------- NumberTicker ---------- */
interface NumberTickerProps {
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export const NumberTicker: React.FC<NumberTickerProps> = ({
  value,
  suffix = '',
  prefix = '',
  className = '',
}) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const duration = 420;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + diff * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
};

/* ---------- StatusBadge ---------- */
type BadgeTone = 'neutral' | 'violet' | 'blue' | 'green' | 'amber' | 'red';

export const StatusBadge: React.FC<{
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', children, className = '' }) => {
  const tones: Record<BadgeTone, string> = {
    neutral: 'bg-zinc-500/15 text-[var(--text-secondary)] border-zinc-500/20',
    violet: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
    blue: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    red: 'bg-red-500/15 text-red-400 border-red-500/25',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

/* ---------- PageHeader ---------- */
export const PageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {eyebrow && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-400">
          {eyebrow}
        </p>
      )}
      <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
        {title}
      </h1>
      <p className="mt-1 text-sm text-[var(--text-secondary)] max-w-2xl">{description}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

/* ---------- EmptyState ---------- */
export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 px-6 py-10 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400">
      {icon}
    </div>
    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
    <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* ---------- HonestyCallout ---------- */
export const HonestyCallout: React.FC<{
  title?: string;
  children: React.ReactNode;
  tone?: 'info' | 'warning';
  className?: string;
}> = ({ title = 'Honest Execution Notice', children, tone = 'info', className = '' }) => (
  <div
    className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
      tone === 'warning'
        ? 'border-amber-500/25 bg-amber-500/8 text-amber-300'
        : 'border-blue-500/20 bg-blue-500/8 text-[var(--text-secondary)]'
    } ${className}`}
  >
    <span className="font-semibold text-[var(--text-primary)]">{title}: </span>
    {children}
  </div>
);

/* ---------- Modal ---------- */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl animate-fade-in-up`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
};
