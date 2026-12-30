import { jsonNoStore } from "@/lib/api/no-store";
import { unifiConfigured } from "@/lib/unifi/client";
import { getState } from "@/lib/unifi/store";
import type { NetStatus } from "@/lib/unifi/types";

export const dynamic = "force-dynamic";

/** Laatste meting van de cron; vraagt zelf niets op bij UniFi. */
export async function GET() {
  const s = await getState();
  return jsonNoStore<NetStatus>({
    configured: unifiConfigured(),
    updatedAt: s.updatedAt,
    failure: s.failure && { since: s.failure.since, message: s.failure.message },
    devices: Object.values(s.devices),
    infra: Object.values(s.infra),
    conflicts: Object.keys(s.conflicts),
  });
}
