import "server-only";
import { fetchNetwork, UnifiError } from "./client";
import { sendPush } from "./push";
import { appendLog, getState, saveState, withLock } from "./store";
import { applyFailure, applyMeasurement } from "./watch";
import type { NetEvent } from "./types";

/** Eén meting: ophalen, vergelijken met de vorige, vastleggen en melden. */
export async function runTick(): Promise<{ ok: boolean; events: number; error?: string }> {
  let result: Awaited<ReturnType<typeof fetchNetwork>> | null = null;
  let error: string | undefined;
  try {
    result = await fetchNetwork();
  } catch (e) {
    if (!(e instanceof UnifiError)) throw e;
    error = e.message;
  }

  const events = await withLock(async (): Promise<NetEvent[]> => {
    const prev = await getState();
    const next = result
      ? applyMeasurement(prev, result.clients, result.devices, Date.now())
      : applyFailure(prev, error ?? "Onbekende fout", Date.now());
    await saveState(next.state);
    await appendLog(next.events);
    return next.events;
  });

  // Veel tegelijk (stroomstoring, switch uit) wordt één melding.
  if (events.length > 3) {
    await sendPush({
      title: `${events.length} netwerkmeldingen`,
      body: events.map((e) => e.title).join(", ").slice(0, 300),
    });
  } else {
    for (const e of events) await sendPush(e);
  }
  return { ok: !error, events: events.length, error };
}
