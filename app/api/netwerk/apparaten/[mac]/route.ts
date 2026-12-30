import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonNoStore } from "@/lib/api/no-store";
import { getState, saveState, withLock } from "@/lib/unifi/store";
import { normalizeMac } from "@/lib/unifi/watch";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  alias: z.string().trim().max(60).nullable().optional(),
  known: z.boolean().optional(),
  watched: z.boolean().optional(),
  /** true = huidig adres vastzetten als het verwachte adres. */
  fixedIp: z.boolean().optional(),
});

type Context = { params: Promise<{ mac: string }> };

/** Past alleen de gegevens in dit dashboard aan, niets op de UDM Pro. */
export async function PATCH(req: Request, { params }: Context) {
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ongeldige invoer" }, { status: 400 });
  const mac = normalizeMac(decodeURIComponent((await params).mac));
  const { alias, known, watched, fixedIp } = parsed.data;

  const device = await withLock(async () => {
    const state = await getState();
    if (!Object.hasOwn(state.devices, mac)) return null;
    const d = state.devices[mac];
    if (alias !== undefined) d.alias = alias || null;
    if (known !== undefined) d.known = known;
    if (watched !== undefined) {
      d.watched = watched;
      d.offlineAlerted = false;
    }
    if (fixedIp !== undefined) {
      d.expectedIp = fixedIp ? d.ip : null;
      d.ipAlertedFor = null;
    }
    await saveState(state);
    return d;
  });
  if (!device) return NextResponse.json({ error: "Apparaat niet gevonden" }, { status: 404 });
  return jsonNoStore({ device });
}

/** Vergeet een apparaat dat weg is; komt het terug, dan geldt het als nieuw. */
export async function DELETE(_req: Request, { params }: Context) {
  const mac = normalizeMac(decodeURIComponent((await params).mac));
  await withLock(async () => {
    const state = await getState();
    delete state.devices[mac];
    await saveState(state);
  });
  return jsonNoStore({ ok: true });
}
