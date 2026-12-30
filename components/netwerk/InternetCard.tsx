"use client";

import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Surface, SurfaceBody } from "@/components/ui/surface";
import { ChartFrame } from "@/components/ui/chart-frame";
import { Metric } from "@/components/ui/metric";
import { StatusPanel } from "@/components/ui/status-panel";
import { cn } from "@/lib/utils";
import { chartTooltipStyle, useChartTheme } from "@/lib/hooks/use-chart-theme";
import { useInternet } from "@/lib/hooks/use-netwerk";
import type { InternetRange } from "@/lib/unifi/types";
import { formatMoment, formatNumber, formatTime } from "./format";

const RANGES: { value: InternetRange; label: string }[] = [
  { value: "24h", label: "24 uur" },
  { value: "7d", label: "7 dagen" },
  { value: "30d", label: "30 dagen" },
];

export function InternetCard() {
  const [range, setRange] = useState<InternetRange>("24h");
  const { data, error, mutate } = useInternet(range, true);
  const theme = useChartTheme();

  const shortLabel = (iso: string) =>
    range === "24h"
      ? formatTime(iso)
      : new Date(iso).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });
  const axis = { tick: { fill: theme.tick, fontSize: 10 }, tickLine: false, axisLine: false } as const;
  const tooltip = {
    contentStyle: chartTooltipStyle(theme),
    labelStyle: { color: theme.tooltipLabel },
    labelFormatter: (label: React.ReactNode) => formatMoment(String(label)),
  };

  return (
    <Surface>
      <SurfaceBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-foreground">{data?.isp ?? "Je internetlijn"}</p>
          <div className="flex gap-1 rounded-full bg-surface-subtle p-1">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  range === r.value ? "bg-accent-pink-soft text-accent-pink" : "text-surface-muted"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {error && !data ? (
          <StatusPanel
            title="Internetgegevens niet beschikbaar"
            message={error.message}
            onRetry={() => void mutate()}
          />
        ) : !data ? (
          <p className="text-caption py-16 text-center text-surface-muted">Laden…</p>
        ) : data.points.length === 0 ? (
          <p className="text-caption py-16 text-center text-surface-muted">
            UniFi heeft voor deze periode geen metingen.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4">
              <Metric label="Vertraging" value={formatNumber(data.avgLatency)} unit="ms" size="sm" />
              <Metric label="Pakketverlies" value={formatNumber(data.packetLoss, 1)} unit="%" size="sm" />
              <Metric
                label="Uitval (schatting)"
                value={data.downMinutes}
                unit="min"
                size="sm"
                accent={data.downMinutes > 0 ? "danger" : "default"}
              />
            </div>
            <div>
              <p className="text-caption mb-2 font-medium text-surface-muted">
                Vertraging in ms: gemiddeld (lijn) en hoogste (streepjes)
              </p>
              <ChartFrame height={160}>
                <ResponsiveContainer width="100%" height={160} minWidth={0}>
                  <ComposedChart data={data.points} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke={theme.grid} vertical={false} />
                    <XAxis dataKey="at" tickFormatter={shortLabel} minTickGap={40} {...axis} />
                    <YAxis {...axis} />
                    <Tooltip {...tooltip} />
                    <Line name="Hoogste" dataKey="maxLatency" stroke="var(--accent-amber)" strokeDasharray="3 3" strokeWidth={1.5} dot={false} isAnimationActive={false} unit=" ms" />
                    <Line name="Gemiddeld" dataKey="avgLatency" stroke="var(--accent-pink)" strokeWidth={2} dot={false} isAnimationActive={false} unit=" ms" />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
            <div>
              <p className="text-caption mb-2 font-medium text-surface-muted">Pakketverlies in %</p>
              <ChartFrame height={90}>
                <ResponsiveContainer width="100%" height={90} minWidth={0}>
                  <ComposedChart data={data.points} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke={theme.grid} vertical={false} />
                    <XAxis dataKey="at" tickFormatter={shortLabel} minTickGap={40} {...axis} />
                    <YAxis allowDecimals={false} domain={[0, (max: number) => Math.max(5, max)]} {...axis} />
                    <Tooltip {...tooltip} cursor={{ fill: theme.cursor }} />
                    <Bar name="Pakketverlies" dataKey="packetLoss" fill="var(--accent-energy)" isAnimationActive={false} minPointSize={0} unit=" %" />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
          </>
        )}
      </SurfaceBody>
    </Surface>
  );
}
