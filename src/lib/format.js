const num = (v) => Number.parseInt(v, 10) || 0;

export function formatBytes(value) {
  const b = num(value);
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(2)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
}

/** The router reports bytes/s; show the bit rate too, as speed tests do. */
export function formatSpeed(value) {
  const b = num(value);
  return `${((b * 8) / 1e6).toFixed(2)} Mbit/s (${formatBytes(b)}/s)`;
}

export function formatDuration(value) {
  const s = Math.max(0, num(value));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
