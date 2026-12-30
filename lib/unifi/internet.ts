import type { InternetHistory, InternetPoint, InternetRange } from "./types";

export interface IspPeriod {
  metricTime: string;
  data?: {
    wan?: {
      avgLatency?: number;
      maxLatency?: number;
      packetLoss?: number;
      uptime?: number;
      ispName?: string;
    } | null;
  } | null;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

function mean(values: (number | null)[]): number | null {
  const ok = values.filter((v): v is number => v !== null);
  return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
}

export function summarizeIsp(periods: IspPeriod[], range: InternetRange): InternetHistory {
  const minutes = range === "24h" ? 5 : 60;
  const sorted = [...periods].sort((a, b) => Date.parse(a.metricTime) - Date.parse(b.metricTime));
  const points: InternetPoint[] = sorted.map((p) => {
    const wan = p.data?.wan;
    return {
      at: p.metricTime,
      avgLatency: num(wan?.avgLatency),
      maxLatency: num(wan?.maxLatency),
      packetLoss: num(wan?.packetLoss),
      uptime: num(wan?.uptime),
    };
  });
  return {
    range,
    isp: sorted.findLast((p) => p.data?.wan?.ispName)?.data?.wan?.ispName ?? null,
    points,
    avgLatency: mean(points.map((p) => p.avgLatency)),
    packetLoss: mean(points.map((p) => p.packetLoss)),
    downMinutes: Math.round(
      points.reduce((sum, p) => sum + (p.uptime === null ? 0 : ((100 - p.uptime) / 100) * minutes), 0)
    ),
  };
}
