import { Router } from "lucide-react";
import { Surface, SurfaceBody } from "@/components/ui/surface";
import { Badge } from "@/components/ui/badge";
import type { InfraDevice } from "@/lib/unifi/types";

const STATES: Record<string, string> = {
  ONLINE: "online",
  OFFLINE: "offline",
  UPDATING: "wordt bijgewerkt",
  GETTING_READY: "start op",
  CONNECTION_INTERRUPTED: "verbinding verbroken",
  ISOLATED: "afgesloten van netwerk",
};

export function InfraCard({ devices }: { devices: InfraDevice[] }) {
  if (devices.length === 0) {
    return <p className="text-caption px-1 text-surface-muted">Nog geen gegevens.</p>;
  }
  return (
    <Surface>
      <SurfaceBody>
        <ul className="divide-y divide-border-subtle">
          {devices.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <Router className="h-5 w-5 shrink-0 text-accent-pink" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{d.name}</p>
                <p className="text-caption truncate text-surface-muted">
                  {[d.model, d.ipAddress, d.firmwareUpdatable && "update beschikbaar"]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Badge variant={d.offlineSince ? "danger" : d.state === "ONLINE" ? "export" : "amber"}>
                {STATES[d.state] ?? d.state.toLowerCase()}
              </Badge>
            </li>
          ))}
        </ul>
      </SurfaceBody>
    </Surface>
  );
}
