/**
 * Format a UTC ISO date string from the backend to Indian Standard Time.
 * Backend returns dates like "2026-03-05T15:08:10.920465" (UTC, no Z suffix).
 */
const IST_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
};

const IST_DATE_ONLY: Intl.DateTimeFormatOptions = {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

/** Parse a backend ISO string (which is UTC but may lack a Z) into a Date. */
function parseUTC(iso: string): Date {
  // Append Z if no timezone info present
  const s = iso.endsWith('Z') || iso.includes('+') || /\d{2}:\d{2}$/.test(iso.slice(-6)) ? iso : iso + 'Z';
  return new Date(s);
}

/** Full date + time in IST, e.g. "5 Mar 2026, 09:38 PM" */
export function formatIST(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    return parseUTC(iso).toLocaleString('en-IN', IST_OPTIONS);
  } catch {
    return iso;
  }
}

/** Date only in IST, e.g. "5 Mar 2026" */
export function formatDateIST(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    return parseUTC(iso).toLocaleDateString('en-IN', IST_DATE_ONLY);
  } catch {
    return iso;
  }
}
