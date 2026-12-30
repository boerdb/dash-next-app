"use client";

import { useState } from "react";
import { Cable, ChevronDown, Eye, Search, Trash2, Wifi } from "lucide-react";
import { Surface, SurfaceBody } from "@/components/ui/surface";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deviceName, isRandomMac } from "@/lib/unifi/watch";
import { forgetDevice, patchDevice, type DevicePatch } from "@/lib/hooks/use-netwerk";
import type { NetDevice, NetStatus } from "@/lib/unifi/types";
import { formatMoment } from "./format";

const FILTERS = [
  { value: "online", label: "Online", test: (d: NetDevice) => d.online },
  { value: "bewaakt", label: "Bewaakt", test: (d: NetDevice) => d.watched },
  { value: "nieuw", label: "Onbekend", test: (d: NetDevice) => !d.known },
  { value: "weg", label: "Offline", test: (d: NetDevice) => !d.online },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

const ipValue = (ip: string | null) =>
  ip ? ip.split(".").reduce((sum, part) => sum * 256 + Number(part), 0) : Infinity;

export function DevicesCard({ data }: { data: NetStatus }) {
  const [filter, setFilter] = useState<Filter>("online");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const uplinks = new Map(data.infra.map((i) => [i.id, i.name]));
  const test = FILTERS.find((f) => f.value === filter)!.test;
  // Zoeken gaat door alle apparaten heen, los van het gekozen filter.
  const shown = data.devices
    .filter((d) =>
      q ? `${d.alias ?? ""} ${d.name} ${d.ip ?? ""} ${d.mac}`.toLowerCase().includes(q) : test(d)
    )
    .sort((a, b) => ipValue(a.ip) - ipValue(b.ip) || a.mac.localeCompare(b.mac));

  return (
    <Surface>
      <SurfaceBody className="space-y-3">
        <label className="flex items-center gap-2 rounded-full bg-surface-subtle px-4 py-2">
          <Search className="h-4 w-4 shrink-0 text-surface-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Zoek op naam, IP of MAC"
            aria-label="Zoek apparaat"
            className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-surface-muted"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={!q && filter === f.value}
              onClick={() => {
                setFilter(f.value);
                setQuery("");
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                !q && filter === f.value
                  ? "bg-accent-pink-soft text-accent-pink"
                  : "bg-surface-subtle text-surface-muted"
              )}
            >
              {f.label} {data.devices.filter(f.test).length}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="text-caption py-6 text-center text-surface-muted">Geen apparaten gevonden.</p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {shown.map((d) => (
              <DeviceRow
                key={d.mac}
                device={d}
                uplink={d.uplinkId ? uplinks.get(d.uplinkId) : undefined}
                open={open === d.mac}
                onToggle={() => setOpen(open === d.mac ? null : d.mac)}
              />
            ))}
          </ul>
        )}
      </SurfaceBody>
    </Surface>
  );
}

function DeviceRow({
  device: d,
  uplink,
  open,
  onToggle,
}: {
  device: NetDevice;
  uplink?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = d.wired ? Cable : Wifi;
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3 text-left"
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            d.online ? "bg-accent-pink-soft text-accent-pink" : "bg-surface-subtle text-surface-muted"
          )}
        >
          <Icon className="h-4 w-4" aria-label={d.wired ? "bekabeld" : "wifi"} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground">{deviceName(d)}</span>
          <span className="text-caption block truncate text-surface-muted">
            {d.online ? [d.ip, uplink].filter(Boolean).join(" · ") : `Weg sinds ${formatMoment(d.lastSeen)}`}
          </span>
        </span>
        {!d.known ? <Badge variant="energy">nieuw</Badge> : null}
        {d.watched ? (
          <Eye
            className={cn("h-4 w-4 shrink-0", d.online ? "text-accent-pink" : "text-accent-danger")}
            aria-label="bewaakt"
          />
        ) : null}
        <ChevronDown
          aria-hidden
          className={cn("h-4 w-4 shrink-0 text-surface-muted transition-transform", open && "rotate-180")}
        />
      </button>
      {open ? <DeviceDetails device={d} /> : null}
    </li>
  );
}

function DeviceDetails({ device: d }: { device: NetDevice }) {
  const [alias, setAlias] = useState(d.alias ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Opslaan mislukt");
    } finally {
      setBusy(false);
    }
  };
  const save = (patch: DevicePatch) => run(() => patchDevice(d.mac, patch));

  return (
    <div className="mb-3 space-y-4 rounded-2xl bg-surface-subtle p-4">
      {!d.known ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-foreground">Herken je dit apparaat?</p>
          <Button size="sm" disabled={busy} onClick={() => save({ known: true })}>
            Ja, dit is bekend
          </Button>
        </div>
      ) : null}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ alias: alias.trim() || null });
        }}
      >
        <input
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          maxLength={60}
          placeholder={d.name || "Eigen naam"}
          aria-label="Eigen naam"
          className="min-w-0 flex-1 rounded-full border border-border bg-surface-raised px-4 py-1.5 text-base text-foreground outline-none"
        />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          className="h-auto"
          disabled={busy || alias.trim() === (d.alias ?? "")}
        >
          Opslaan
        </Button>
      </form>

      <Toggle
        label="Bewaken"
        hint="Melding als het apparaat 3 minuten weg is"
        checked={d.watched}
        disabled={busy}
        onChange={(watched) => save({ watched })}
      />
      <Toggle
        label="Vast IP-adres"
        hint={
          d.expectedIp
            ? `Melding als het niet ${d.expectedIp} is`
            : `Melding als het adres verandert${d.ip ? ` (nu ${d.ip})` : ""}`
        }
        checked={d.expectedIp !== null}
        disabled={busy || (!d.ip && !d.expectedIp)}
        onChange={(fixedIp) => save({ fixedIp })}
      />

      <p className="text-caption break-words text-surface-muted">
        MAC {d.mac}
        {isRandomMac(d.mac) ? " (willekeurig adres, meestal een telefoon of tablet)" : ""} · voor het eerst gezien{" "}
        {formatMoment(d.firstSeen)}
      </p>
      {!d.online ? (
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => forgetDevice(d.mac))}>
          <Trash2 className="h-4 w-4" />
          Uit de lijst halen
        </Button>
      ) : null}
      {error ? <p className="text-caption text-accent-danger">{error}</p> : null}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="text-caption block text-surface-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 accent-[var(--accent-pink)]"
      />
    </label>
  );
}
