import { NextResponse } from "next/server";
import { db, MIGRATIONS } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Health check for load balancers / uptime monitors. */
export async function GET() {
  try {
    const v = (db().prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
    return NextResponse.json({ ok: true, schema: v, expected: MIGRATIONS.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 503 });
  }
}
