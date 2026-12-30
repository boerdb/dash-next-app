"use client";

import { useState } from "react";
import { PartyPopper, RefreshCw, Siren } from "lucide-react";
import { Surface, SurfaceBody } from "@/components/ui/surface";
import { IconButton } from "@/components/ui/button";
import { Metric } from "@/components/ui/metric";
import { cn } from "@/lib/utils";
import { refreshNetwerk } from "@/lib/hooks/use-netwerk";
import { formatTime } from "./format";
import type { NetStatus } from "@/lib/unifi/types";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function NetHero({ data }: { data: NetStatus }) {
  const [busy, setBusy] = useState(false);
  const online = data.devices.filter((d) => d.online).length;
  const away = data.devices.filter((d) => d.watched && !d.online).length;
  const unknown = data.devices.filter((d) => !d.known).length;
  const infraDown = data.infra.filter((d) => d.offlineSince).length;

  const problems = [
    data.failure?.message,
    infraDown > 0 && `${plural(infraDown, "UniFi-apparaat", "UniFi-apparaten")} offline`,
    away > 0 && `${plural(away, "bewaakt apparaat", "bewaakte apparaten")} weg`,
    unknown > 0 && plural(unknown, "onbekend apparaat", "onbekende apparaten"),
    data.conflicts.length > 0 && `dubbel IP-adres: ${data.conflicts.join(", ")}`,
  ].filter((p): p is string => Boolean(p));
  const ok = problems.length === 0;
  const Icon = ok ? PartyPopper : Siren;

  const refresh = async () => {
    setBusy(true);
    await refreshNetwerk();
    setBusy(false);
  };

  return (
    <Surface className="relative overflow-hidden">
      <div
        aria-hidden
        className="absolute -right-10 -top-14 h-40 w-40 rotate-12 rounded-[2.5rem] bg-accent-pink-soft"
      />
      <div
        aria-hidden
        className="absolute right-20 top-16 h-16 w-16 -rotate-12 rounded-2xl bg-accent-amber-soft"
      />
      <SurfaceBody className="relative">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex h-12 w-12 shrink-0 -rotate-6 items-center justify-center rounded-2xl",
              ok ? "bg-accent-pink-soft text-accent-pink" : "bg-accent-energy-soft text-accent-energy"
            )}
          >
            <Icon className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-foreground">{ok ? "Alles draait" : "Even kijken"}</p>
            <p className="text-caption mt-0.5 text-surface-muted">
              {ok ? "Geen bijzonderheden op je netwerk" : problems.join(" · ")}
            </p>
          </div>
          <IconButton onClick={refresh} disabled={busy} aria-label="Nu opnieuw meten">
            <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
          </IconButton>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4">
          <Metric label="Online" value={online} />
          <Metric label="Bewaakt" value={data.devices.filter((d) => d.watched).length} />
          <Metric label="Gemeten" value={data.updatedAt ? formatTime(data.updatedAt) : "–"} />
        </div>
      </SurfaceBody>
    </Surface>
  );
}
