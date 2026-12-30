"use client";

import { BellRing, Trash2 } from "lucide-react";
import { Surface, SurfaceBody } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";
import { clearNetLog, useNetLog } from "@/lib/hooks/use-netwerk";
import { useNetwerkPush, type PushStatus } from "@/lib/hooks/use-netwerk-push";
import { formatMoment } from "./format";

const HINTS: Record<PushStatus, string> = {
  laden: "Even kijken…",
  "niet-beschikbaar": "Deze browser ondersteunt hier geen meldingen.",
  ios: "Zet ThuisDash eerst op je beginscherm en open hem daar.",
  geweigerd: "Meldingen zijn geblokkeerd. Zet ze aan bij de instellingen van je toestel.",
  uit: "Krijg bericht als er iets wegvalt of een onbekend apparaat verschijnt.",
  aan: "Meldingen staan aan op dit toestel.",
};

export function AlertsCard() {
  const push = useNetwerkPush();
  const { data } = useNetLog();
  const entries = data?.entries ?? [];

  return (
    <Surface>
      <SurfaceBody className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 rotate-6 items-center justify-center rounded-2xl bg-accent-amber-soft text-accent-amber">
            <BellRing className="h-5 w-5" aria-hidden />
          </span>
          <p className="min-w-[12rem] flex-1 text-sm text-foreground">{HINTS[push.status]}</p>
          {push.status === "uit" ? (
            <Button size="sm" disabled={push.busy} onClick={push.enable}>
              Aanzetten
            </Button>
          ) : null}
          {push.status === "aan" ? (
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={push.busy} onClick={push.test}>
                Test
              </Button>
              <Button variant="ghost" size="sm" disabled={push.busy} onClick={push.disable}>
                Uitzetten
              </Button>
            </div>
          ) : null}
        </div>
        {push.message ? <p className="text-caption text-surface-muted">{push.message}</p> : null}

        {entries.length === 0 ? (
          <p className="text-caption text-surface-muted">Nog niets gebeurd.</p>
        ) : (
          <>
            <ul className="max-h-96 divide-y divide-border-subtle overflow-y-auto">
              {entries.map((e) => (
                <li key={e.id} className="py-2.5">
                  <p className="text-sm font-medium text-foreground">{e.title}</p>
                  <p className="text-caption text-surface-muted">
                    {formatMoment(e.at)} · {e.body}
                  </p>
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="sm" onClick={() => void clearNetLog()}>
              <Trash2 className="h-4 w-4" />
              Geschiedenis wissen
            </Button>
          </>
        )}
      </SurfaceBody>
    </Surface>
  );
}
