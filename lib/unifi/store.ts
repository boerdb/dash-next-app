import "server-only";
import { randomUUID } from "node:crypto";
import { readJson, writeJson } from "@/lib/tahoma/storage";
import { emptyNetState, type NetEvent, type NetLogEntry, type NetState } from "./types";

const STATE_FILE = "netwerk-state.json";
const LOG_FILE = "netwerk-log.json";
const MAX_LOG = 200;

// Via globalThis: elke route kan zijn eigen kopie van deze module hebben.
const shared = globalThis as typeof globalThis & { __netwerkLock?: Promise<unknown> };

/** Voert schrijfacties na elkaar uit, zodat cron en knoppen elkaar niet overschrijven. */
export function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = (shared.__netwerkLock ?? Promise.resolve()).then(fn, fn);
  shared.__netwerkLock = run.catch(() => undefined);
  return run;
}

export async function getState(): Promise<NetState> {
  return { ...emptyNetState, ...(await readJson<Partial<NetState>>(STATE_FILE, {})) };
}

export function saveState(state: NetState): Promise<void> {
  return writeJson(STATE_FILE, state);
}

export function getLog(): Promise<NetLogEntry[]> {
  return readJson<NetLogEntry[]>(LOG_FILE, []);
}

export async function appendLog(events: NetEvent[]): Promise<void> {
  if (events.length === 0) return;
  const added = events.map((e) => ({ ...e, id: randomUUID() })).reverse();
  await writeJson(LOG_FILE, [...added, ...(await getLog())].slice(0, MAX_LOG));
}

export function clearLog(): Promise<void> {
  return withLock(() => writeJson(LOG_FILE, []));
}
