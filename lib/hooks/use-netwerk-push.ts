"use client";

import { useEffect, useState } from "react";

export type PushStatus = "laden" | "niet-beschikbaar" | "ios" | "geweigerd" | "uit" | "aan";

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const raw = atob(
    (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  );
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function post<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/netwerk/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Fout ${res.status}`);
  return data;
}

const getSubscription = async () =>
  (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;

async function readStatus(): Promise<PushStatus> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "niet-beschikbaar";
  }
  if (Notification.permission === "denied") return "geweigerd";
  if (!(await navigator.serviceWorker.getRegistration())) return "niet-beschikbaar";
  const sub = await getSubscription();
  if (!sub) return "uit";
  const { subscribed } = await post<{ subscribed: boolean }>({
    action: "status",
    endpoint: sub.endpoint,
  });
  return subscribed ? "aan" : "uit";
}

export function useNetwerkPush() {
  const [status, setStatus] = useState<PushStatus>("laden");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    readStatus()
      .catch((): PushStatus => "uit")
      .then((s) => active && setStatus(s));
    return () => {
      active = false;
    };
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Er ging iets mis");
    } finally {
      setBusy(false);
    }
  };

  const enable = () =>
    run(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "geweigerd" : "uit");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const res = await fetch("/api/netwerk/push");
      if (!res.ok) throw new Error(`Fout ${res.status}`);
      const { publicKey } = (await res.json()) as { publicKey: string };
      // Een oud abonnement kan bij een andere sleutel horen; altijd opnieuw aanmelden.
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      });
      await post({ action: "aan", subscription: sub.toJSON() });
      setStatus("aan");
    });

  const disable = () =>
    run(async () => {
      const sub = await getSubscription();
      if (sub) {
        await post({ action: "uit", endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setStatus("uit");
    });

  const test = () =>
    run(async () => {
      const sub = await getSubscription();
      if (!sub) throw new Error("Meldingen staan niet aan op dit toestel");
      await post({ action: "test", endpoint: sub.endpoint });
      setMessage("Testmelding verstuurd.");
    });

  return { status, busy, message, enable, disable, test };
}
