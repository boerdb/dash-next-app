import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonNoStore } from "@/lib/api/no-store";
import { fetchInternet } from "@/lib/unifi/client";

export const dynamic = "force-dynamic";

const rangeSchema = z.enum(["24h", "7d", "30d"]).catch("24h");

export async function GET(req: NextRequest) {
  try {
    return jsonNoStore(await fetchInternet(rangeSchema.parse(req.nextUrl.searchParams.get("range"))));
  } catch (e) {
    console.error("Netwerk internet:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Internetgegevens ophalen mislukt" },
      { status: 502 }
    );
  }
}
