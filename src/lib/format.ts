const DATE_FMT = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DATETIME_FMT = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(iso: string): string {
  return DATE_FMT.format(new Date(iso)).replace(/\//g, '-');
}

export function formatDateTime(iso: string): string {
  return DATETIME_FMT.format(new Date(iso)).replace(/\//g, '-');
}

export function formatRatio(value: number, digits = 3): string {
  return value.toFixed(digits);
}

export function formatPercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatSigned(value: number, digits = 3): string {
  if (Math.abs(value) < 0.0005) return '—';
  return `${value > 0 ? '+' : '-'}${Math.abs(value).toFixed(digits)}`;
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value);
}

export function daysBetween(fromIso: string, to: Date = new Date()): number {
  const from = new Date(fromIso);
  const ms = to.getTime() - from.getTime();
  return Math.floor(ms / 86400000);
}

