"use client";

import useSWR, { mutate as swrMutate } from "swr";
import { FetchError, jsonFetcher } from "@/lib/fetcher";
import type { InternetHistory, InternetRange, NetLogEntry, NetStatus } from "@/lib/unifi/types";

const STATUS = "/api/netwerk/status";
const LOG = "/api/netwerk/log";

export function useNetStatus() {
  return useSWR<NetStatus, FetchError>(STATUS, jsonFetcher, {
    refreshInterval: 30_000,
    keepPreviousData: true,
  });
}

export function useInternet(range: InternetRange, enabled: boolean) {
  return useSWR<InternetHistory, FetchError>(
    enabled ? `/api/netwerk/internet?range=${range}` : null,
    jsonFetcher,
    { refreshInterval: 5 * 60_000 }
  );
}

export function useNetLog() {
  return useSWR<{ entries: NetLogEntry[] }, FetchError>(LOG, jsonFetcher, {
    refreshInterval: 60_000,
    keepPreviousData: true,
  });
}

async function send(url: string, method: string, body?: unknown): Promise<void> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Fout ${res.status}`);
  }
}

export interface DevicePatch {
  alias?: string | null;
  known?: boolean;
  watched?: boolean;
  fixedIp?: boolean;
}

const deviceUrl = (mac: string) => `/api/netwerk/apparaten/${encodeURIComponent(mac)}`;

export async function patchDevice(mac: string, patch: DevicePatch): Promise<void> {
  await send(deviceUrl(mac), "PATCH", patch);
  await swrMutate(STATUS);
}

export async function forgetDevice(mac: string): Promise<void> {
  await send(deviceUrl(mac), "DELETE");
  await swrMutate(STATUS);
}

export async function clearNetLog(): Promise<void> {
  await send(LOG, "DELETE");
  await swrMutate(LOG);
}

/** Doet meteen een nieuwe meting en ververst daarna de pagina. */
export async function refreshNetwerk(): Promise<void> {
  await send("/api/netwerk/tick", "POST").catch(() => undefined);
  await Promise.all([swrMutate(STATUS), swrMutate(LOG)]);
}
