/**
 * Formats a number with standard 3-digit thousand separators (e.g., 347,000 or 28,119.00).
 * Explicitly requested by the shop owner so large LKR values are easy to read while typing and viewing.
 */
export function formatCurrency(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-US');
}

export function formatWeight(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00';
  return Number(value.toFixed(decimals)).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formats raw numeric input string with thousand separators while preserving decimal typing.
 */
export function formatNumericInput(value: number, allowDecimals = true): string {
  if (value === 0 || !Number.isFinite(value)) return '';
  if (!allowDecimals) {
    return Math.round(value).toLocaleString('en-US');
  }
  const parts = String(value).split('.');
  const intPart = Number(parts[0]).toLocaleString('en-US');
  return parts.length > 1 ? `${intPart}.${parts[1]}` : intPart;
}

export function parseNumericInput(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  if (cleaned === '' || cleaned === '.') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatDateShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
