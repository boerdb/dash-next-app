import type {
  NetDevice,
  NetEvent,
  NetState,
  UnifiClient,
  UnifiDevice,
} from "./types";

/** Zo lang moet iets weg zijn voordat er een melding komt (korte wifi-dips tellen niet). */
export const OFFLINE_AFTER_MS = 3 * 60_000;
export const FAILURE_AFTER_MS = 5 * 60_000;
const CONFLICT_AFTER_MS = 3 * 60_000;
const MIN_MISSES = 2;

/** Apparaten die bij de eerste meting meteen bewaakt worden. */
export const DEFAULT_WATCHED_IPS = [
  "192.168.1.58", // ZimaOS
  "192.168.1.81", // radio-pc (RSAS)
  "192.168.10.76", // Hue-bridge
  "192.168.10.124", // Tahoma
  "192.168.10.178", // P1-meter
];

const INFRA_DOWN = new Set(["OFFLINE", "CONNECTION_INTERRUPTED", "ISOLATED"]);

export function normalizeMac(mac: string): string {
  return mac.trim().toLowerCase().replace(/-/g, ":");
}

/** Lokaal beheerd MAC-adres: telefoons verzinnen er zelf een per netwerk. */
export function isRandomMac(mac: string): boolean {
  return /^[0-9a-f][26ae]/i.test(mac);
}

export function deviceName(d: Pick<NetDevice, "alias" | "name" | "mac">): string {
  return d.alias || d.name || d.mac;
}

function elapsed(since: string, nowMs: number): number {
  return nowMs - Date.parse(since);
}

/** Verwerkt één geslaagde meting. Verandert de invoer niet. */
export function applyMeasurement(
  prev: NetState,
  clients: UnifiClient[],
  infra: UnifiDevice[],
  nowMs: number
): { state: NetState; events: NetEvent[] } {
  const now = new Date(nowMs).toISOString();
  const state: NetState = structuredClone(prev);
  const events: NetEvent[] = [];
  const add = (kind: NetEvent["kind"], title: string, body: string) =>
    events.push({ kind, title, body, at: now });

  if (state.failure?.alerted) {
    add("hersteld", "Netwerk weer bereikbaar", "De UDM Pro geeft weer gegevens door.");
  }
  state.failure = null;

  const seen = new Set<string>();
  const macsByIp = new Map<string, string[]>();

  for (const c of clients) {
    if (!c.macAddress) continue;
    const mac = normalizeMac(c.macAddress);
    if (seen.has(mac)) continue;
    seen.add(mac);
    const ip = c.ipAddress || null;
    if (ip) macsByIp.set(ip, [...(macsByIp.get(ip) ?? []), mac]);

    let d = state.devices[mac];
    if (!d) {
      d = {
        mac,
        name: c.name ?? "",
        alias: null,
        ip,
        wired: c.type === "WIRED",
        uplinkId: c.uplinkDeviceId ?? null,
        firstSeen: now,
        lastSeen: now,
        online: true,
        misses: 0,
        known: !state.baselineDone,
        watched: !state.baselineDone && !!ip && DEFAULT_WATCHED_IPS.includes(ip),
        offlineAlerted: false,
        expectedIp: null,
        ipAlertedFor: null,
      };
      state.devices[mac] = d;
      if (state.baselineDone) {
        add("nieuw", "Onbekend apparaat", `${deviceName(d)} is nieuw op je netwerk${ip ? ` (${ip})` : ""}.`);
      }
    }

    d.name = c.name || d.name;
    d.ip = ip ?? d.ip;
    d.wired = c.type === "WIRED";
    d.uplinkId = c.uplinkDeviceId ?? null;
    d.lastSeen = now;
    d.online = true;
    d.misses = 0;

    if (d.offlineAlerted) {
      add("terug", `${deviceName(d)} is terug`, "Het apparaat is weer verbonden.");
      d.offlineAlerted = false;
    }
    if (d.expectedIp && ip) {
      if (ip === d.expectedIp) d.ipAlertedFor = null;
      else if (d.ipAlertedFor !== ip) {
        add("ip", `${deviceName(d)} heeft een ander adres`, `Verwacht ${d.expectedIp}, nu ${ip}.`);
        d.ipAlertedFor = ip;
      }
    }
  }

  for (const d of Object.values(state.devices)) {
    if (seen.has(d.mac)) continue;
    d.online = false;
    d.misses += 1;
    if (
      d.watched &&
      !d.offlineAlerted &&
      d.misses >= MIN_MISSES &&
      elapsed(d.lastSeen, nowMs) >= OFFLINE_AFTER_MS
    ) {
      add("weg", `${deviceName(d)} is weg`, "Het apparaat is al enkele minuten niet verbonden.");
      d.offlineAlerted = true;
    }
  }

  const conflicts: NetState["conflicts"] = {};
  for (const [ip, macs] of macsByIp) {
    if (macs.length < 2) continue;
    const c = state.conflicts[ip] ?? { since: now, alerted: false };
    if (!c.alerted && elapsed(c.since, nowMs) >= CONFLICT_AFTER_MS) {
      const names = macs.map((m) => deviceName(state.devices[m])).join(" en ");
      add("conflict", `Dubbel IP-adres ${ip}`, `${names} gebruiken hetzelfde adres.`);
      c.alerted = true;
    }
    conflicts[ip] = c;
  }
  state.conflicts = conflicts;

  const nextInfra: NetState["infra"] = {};
  for (const dev of infra) {
    const old = state.infra[dev.id];
    const down = INFRA_DOWN.has(dev.state);
    const offlineSince = down ? (old?.offlineSince ?? now) : null;
    let alerted = old?.alerted ?? false;
    if (offlineSince && !alerted && elapsed(offlineSince, nowMs) >= OFFLINE_AFTER_MS) {
      add("weg", `${dev.name} is weg`, "Deze UniFi-apparatuur is al enkele minuten offline.");
      alerted = true;
    } else if (!down && alerted) {
      add("terug", `${dev.name} is terug`, "Deze UniFi-apparatuur werkt weer.");
      alerted = false;
    }
    nextInfra[dev.id] = { ...dev, offlineSince, alerted };
  }
  state.infra = nextInfra;

  // Een lege lijst is geen bruikbare nulmeting: dan zou straks alles "nieuw" zijn.
  if (seen.size > 0) state.baselineDone = true;
  state.updatedAt = now;
  return { state, events };
}

/** Verwerkt een mislukte meting: apparaten blijven zoals ze waren. */
export function applyFailure(
  prev: NetState,
  message: string,
  nowMs: number
): { state: NetState; events: NetEvent[] } {
  const now = new Date(nowMs).toISOString();
  const state: NetState = structuredClone(prev);
  const events: NetEvent[] = [];
  const failure = { ...(state.failure ?? { since: now, alerted: false }), message };
  if (!failure.alerted && elapsed(failure.since, nowMs) >= FAILURE_AFTER_MS) {
    events.push({ kind: "storing", title: "Netwerk niet bereikbaar", body: message, at: now });
    failure.alerted = true;
  }
  state.failure = failure;
  return { state, events };
}
