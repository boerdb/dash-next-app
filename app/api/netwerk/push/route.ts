import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonNoStore } from "@/lib/api/no-store";
import { getPublicKey, isSubscribed, sendPush, subscribe, unsubscribe } from "@/lib/unifi/push";

export const dynamic = "force-dynamic";

const endpoint = z.url({ protocol: /^https$/ }).max(1000);
const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("aan"),
    subscription: z.object({
      endpoint,
      keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
    }),
  }),
  z.object({ action: z.enum(["uit", "status", "test"]), endpoint }),
]);

export async function GET() {
  return jsonNoStore({ publicKey: await getPublicKey() });
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ongeldige invoer" }, { status: 400 });
  const body = parsed.data;
  if (body.action === "aan") {
    await subscribe(body.subscription);
    return jsonNoStore({ subscribed: true });
  }
  if (body.action === "uit") {
    await unsubscribe([body.endpoint]);
    return jsonNoStore({ subscribed: false });
  }
  if (body.action === "status") {
    return jsonNoStore({ subscribed: await isSubscribed(body.endpoint) });
  }
  const sent = await sendPush(
    { title: "Testmelding", body: "Meldingen van je netwerk werken." },
    body.endpoint
  );
  if (sent === 0) {
    return NextResponse.json({ error: "De melding kon niet worden verstuurd" }, { status: 502 });
  }
  return jsonNoStore({ sent });
}
