const tz = "Europe/Amsterdam";

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: tz });
}

export function formatMoment(iso: string): string {
  return new Date(iso).toLocaleString("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz,
  });
}

export function formatNumber(value: number | null, digits = 0): string {
  return value === null
    ? "–"
    : value.toLocaleString("nl-NL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
