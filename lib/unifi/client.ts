import "server-only";
import { summarizeIsp, type IspPeriod } from "./internet";
import type { InternetHistory, InternetRange, UnifiClient, UnifiDevice } from "./types";

/**
 * UniFi via de cloud (api.ui.com). De VPS kan de UDM Pro niet rechtstreeks bereiken;
 * de connector geeft verzoeken door. Deze client doet uitsluitend GET-verzoeken.
 */
const BASE = (process.env.UNIFI_API_BASE || "https://api.ui.com").replace(/\/$/, "");
const PAGE_SIZE = 200;

export class UnifiError extends Error {}

export function unifiConfigured(): boolean {
  return Boolean(process.env.UNIFI_API_KEY?.trim());
}

async function get<T>(path: string): Promise<T> {
  const key = process.env.UNIFI_API_KEY?.trim();
  if (!key) throw new UnifiError("Er is nog geen UniFi-sleutel ingesteld.");
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { "X-API-KEY": key, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new UnifiError("De UniFi-cloud antwoordt niet.");
  }
  if (res.status === 401 || res.status === 403) {
    throw new UnifiError("UniFi weigert de sleutel. Controleer of hij nog geldig is en rechten heeft.");
  }
  if (res.status === 429) throw new UnifiError("Te veel verzoeken aan UniFi.");
  if (!res.ok) {
    throw new UnifiError(`De UDM Pro is via de cloud niet bereikbaar (fout ${res.status}).`);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new UnifiError("UniFi gaf een onleesbaar antwoord.");
  }
}

interface Host {
  id: string;
  type?: string;
  reportedState?: { hardware?: { shortname?: string } } | null;
}

let ids: { host: string; site: string } | null = null;

async function getHostId(): Promise<string> {
  const fixed = process.env.UNIFI_HOST_ID?.trim();
  if (fixed) return fixed;
  const { data } = await get<{ data: Host[] }>("/v1/hosts");
  const host =
    data.find((h) => h.reportedState?.hardware?.shortname === "UDMPRO") ??
    data.find((h) => h.type === "console" || h.type === "ucore") ??
    data[0];
  if (!host) throw new UnifiError("Geen UniFi-console gevonden bij deze sleutel.");
  return host.id;
}

const network = (host: string, path: string) =>
  `/v1/connector/consoles/${host}/proxy/network/integration/v1${path}`;

async function getAll<T>(host: string, path: string): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const page = await get<{ data: T[]; totalCount: number }>(
      network(host, `${path}?offset=${out.length}&limit=${PAGE_SIZE}`)
    );
    if (!Array.isArray(page.data)) throw new UnifiError("UniFi gaf een onverwacht antwoord.");
    out.push(...page.data);
    if (page.data.length === 0 || out.length >= page.totalCount) return out;
  }
}

async function getIds() {
  if (ids) return ids;
  const host = await getHostId();
  const sites = await getAll<{ id: string; internalReference?: string }>(host, "/sites");
  const site = sites.find((s) => s.internalReference === "default") ?? sites[0];
  if (!site) throw new UnifiError("Geen netwerk gevonden op de UDM Pro.");
  ids = { host, site: site.id };
  return ids;
}

export async function fetchNetwork(): Promise<{ clients: UnifiClient[]; devices: UnifiDevice[] }> {
  const { host, site } = await getIds();
  const [clients, devices] = await Promise.all([
    getAll<UnifiClient>(host, `/sites/${site}/clients`),
    getAll<UnifiDevice>(host, `/sites/${site}/devices`),
  ]);
  return { clients, devices };
}

const CACHE_MS = 4 * 60_000;
const cache = new Map<InternetRange, { at: number; value: InternetHistory }>();

export async function fetchInternet(range: InternetRange): Promise<InternetHistory> {
  const hit = cache.get(range);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const host = ids?.host ?? (await getHostId());
  const { data } = await get<{ data: { hostId: string; periods?: IspPeriod[] | null }[] }>(
    `/v1/isp-metrics/${range === "24h" ? "5m" : "1h"}?duration=${range}`
  );
  const periods = data.filter((d) => d.hostId === host).flatMap((d) => d.periods ?? []);
  const value = summarizeIsp(periods, range);
  cache.set(range, { at: Date.now(), value });
  return value;
}
