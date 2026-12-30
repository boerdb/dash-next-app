import "server-only";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { readJson, writeJson } from "@/lib/tahoma/storage";
import { withLock } from "./store";
import type { NetEvent } from "./types";

const FILE = "netwerk-push.json";
const MAX_SUBSCRIPTIONS = 20;

export interface PushSubscriptionData {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

interface PushData {
  /** Eenmalig aangemaakt; bij verlies moeten toestellen zich opnieuw aanmelden. */
  vapid: { publicKey: string; privateKey: string } | null;
  subscriptions: PushSubscriptionData[];
}

const read = () => readJson<PushData>(FILE, { vapid: null, subscriptions: [] });

function update<T>(fn: (data: PushData) => T): Promise<T> {
  return withLock(async () => {
    const data = await read();
    const result = fn(data);
    await writeJson(FILE, data);
    return result;
  });
}

export async function getPublicKey(): Promise<string> {
  const existing = (await read()).vapid;
  if (existing) return existing.publicKey;
  return update((d) => (d.vapid ??= generateVAPIDKeys()).publicKey);
}

export async function isSubscribed(endpoint: string): Promise<boolean> {
  return (await read()).subscriptions.some((s) => s.endpoint === endpoint);
}

export async function subscribe(sub: PushSubscriptionData): Promise<void> {
  await update((d) => {
    d.subscriptions = [...d.subscriptions.filter((s) => s.endpoint !== sub.endpoint), sub].slice(
      -MAX_SUBSCRIPTIONS
    );
  });
}

export async function unsubscribe(endpoints: string[]): Promise<void> {
  await update((d) => {
    d.subscriptions = d.subscriptions.filter((s) => !endpoints.includes(s.endpoint));
  });
}

/** Niet aanroepen binnen withLock: verlopen toestellen opruimen gebruikt dezelfde lock. */
export async function sendPush(
  message: Pick<NetEvent, "title" | "body">,
  onlyEndpoint?: string
): Promise<number> {
  const { vapid, subscriptions } = await read();
  if (!vapid) return 0;
  const targets = subscriptions.filter((s) => !onlyEndpoint || s.endpoint === onlyEndpoint);
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    targets.map(async (sub) => {
      try {
        await sendNotification(sub, JSON.stringify({ ...message, url: "/netwerk" }), {
          TTL: 24 * 60 * 60,
          timeout: 10_000,
          vapidDetails: { subject: "https://dash.clvs.nl", ...vapid },
        });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(sub.endpoint);
        else console.error("Netwerk push:", status ?? e);
      }
    })
  );
  if (gone.length > 0) await unsubscribe(gone);
  return sent;
}
