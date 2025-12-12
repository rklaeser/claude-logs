import { format } from 'date-fns';

/**
 * Converts various date types to JavaScript Date
 */
export function toDate(date: Date | string | null | undefined): Date | null {
  if (!date) return null;
  if (date instanceof Date) return date;
  return new Date(date);
}

/**
 * Formats a date in Vercel style: relative time for last 24 hours, "Nov 13" otherwise
 */
export function formatHumanDate(date: Date | string | null | undefined): string {
  if (!date) return 'N/A';

  const jsDate = toDate(date);
  if (!jsDate) return 'N/A';

  const now = new Date();
  const diffMs = now.getTime() - jsDate.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  // Show relative time for dates within the last 24 hours
  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    if (diffMins < 1) {
      return 'just now';
    } else if (diffMins < 60) {
      return `${diffMins} min ago`;
    } else {
      return `${diffHours} hr ago`;
    }
  }

  return format(jsDate, 'MMM d');
}

/**
 * Formats a date with year: "Nov 13, 2024"
 */
export function formatHumanDateWithYear(date: Date | string | null | undefined): string {
  if (!date) return 'N/A';

  const jsDate = toDate(date);
  if (!jsDate) return 'N/A';

  return format(jsDate, 'MMM d, yyyy');
}

/**
 * Formats a date in compact style: "Nov 13, 2:34 PM"
 */
export function formatCompactDate(date: Date | string | null | undefined): string {
  if (!date) return '—';

  const jsDate = toDate(date);
  if (!jsDate) return '—';

  return format(jsDate, 'MMM d, h:mm a');
}

/**
 * Formats a date in compact style: "15m ago", "2h ago", or "Nov 13" for older dates
 */
export function formatCompactTime(date: Date | string | null | undefined): string {
  if (!date) return '—';

  const jsDate = toDate(date);
  if (!jsDate) return '—';

  const now = new Date();
  const diffMs = now.getTime() - jsDate.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${diffHours}h ago`;
  }

  return format(jsDate, 'MMM d');
}
