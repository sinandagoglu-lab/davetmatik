import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { users } from "@/lib/repo/users";
import { GUIDE_KEYS } from "@/lib/guide";

/** Used by the standalone design editor to remember a finished tour. */
export async function POST(req: Request) {
  const user = await currentUser();
  const { key } = (await req.json().catch(() => ({}))) as { key?: string };
  if (!user || !key || !GUIDE_KEYS.includes(key)) return NextResponse.json({ ok: false }, { status: 400 });
  users.setGuide(user.id, { ...users.guide(user), [key]: true });
  return NextResponse.json({ ok: true });
}
