import { jsonNoStore } from "@/lib/api/no-store";
import { clearLog, getLog } from "@/lib/unifi/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return jsonNoStore({ entries: await getLog() });
}

export async function DELETE() {
  await clearLog();
  return jsonNoStore({ ok: true });
}
