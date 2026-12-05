import type { Booking, BookingPartySummary, BookingStatus } from '@/types';

const STATUS_STYLES: Record<BookingStatus, string> = {
  REQUESTED: 'bg-amber-50 text-amber-800 border-amber-200',
  DISPATCHING: 'bg-amber-50 text-amber-800 border-amber-200',
  ASSIGNED: 'bg-blue-50 text-blue-800 border-blue-200',
  EN_ROUTE: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  ARRIVED: 'bg-violet-50 text-violet-800 border-violet-200',
  IN_CONSULTATION: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  QUOTED: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  APPROVED_FOR_EXECUTION: 'bg-teal-50 text-teal-800 border-teal-200',
  COMPLETED: 'bg-zinc-900 text-white border-zinc-900',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  NO_DESIGNER_AVAILABLE: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

export function getBookingStatusClass(status: BookingStatus): string {
  return STATUS_STYLES[status] || 'bg-zinc-100 text-zinc-700 border-zinc-200';
}

export function getPartySummary(
  party: BookingPartySummary | string | null | undefined
): BookingPartySummary | null {
  if (!party || typeof party === 'string') return null;
  return party;
}

const TEN_MIN_MS = 10 * 60 * 1000;

export function formatRemainingMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getSlaCountdownText(booking: Booking, nowMs: number | null): {
  label: string;
  breached: boolean;
} {
  if (booking.slaMetrics?.slaBreached) {
    return { label: 'SLA Breached', breached: true };
  }
  if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
    return { label: 'Closed', breached: false };
  }
  if (nowMs === null) {
    return { label: 'Syncing timer...', breached: false };
  }

  const startBase =
    booking.status === 'IN_CONSULTATION' && booking.slaMetrics?.arrivedAt
      ? new Date(booking.slaMetrics.arrivedAt).getTime()
      : new Date(booking.slaMetrics?.requestedAt || booking.createdAt).getTime();

  const remaining = startBase + TEN_MIN_MS - nowMs;
  if (remaining <= 0) {
    return { label: '00:00 (Overdue)', breached: true };
  }

  const prefix = booking.status === 'IN_CONSULTATION' ? 'Session' : 'SLA';
  return { label: `${prefix} ${formatRemainingMs(remaining)}`, breached: false };
}

