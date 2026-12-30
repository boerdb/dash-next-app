import { NextResponse } from "next/server";
import { jsonNoStore } from "@/lib/api/no-store";
import { unifiConfigured } from "@/lib/unifi/client";
import { runTick } from "@/lib/unifi/tick";

export const dynamic = "force-dynamic";

/**
 * Meting van het netwerk. Toegang (cookie of cronsleutel) regelt proxy.ts.
 *   * * * * * curl -sf -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/netwerk/tick
 */
export async function POST() {
  if (!unifiConfigured()) return jsonNoStore({ ok: true, skipped: true });
  try {
    return jsonNoStore(await runTick());
  } catch (e) {
    console.error("Netwerk tick:", e);
    return NextResponse.json({ error: "Netwerkmeting mislukt" }, { status: 500 });
  }
}
