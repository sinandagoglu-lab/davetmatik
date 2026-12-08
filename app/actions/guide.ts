"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { users } from "@/lib/repo/users";
import { GUIDE_KEYS } from "@/lib/guide";

/** Remember that the user finished a tour or dismissed a tip. */
export async function markGuide(key: string) {
  const user = await currentUser();
  if (!user || !GUIDE_KEYS.includes(key)) return;
  users.setGuide(user.id, { ...users.guide(user), [key]: true });
}

/** Show all tours and tips again. */
export async function resetGuide() {
  const user = await currentUser();
  if (!user) return;
  users.setGuide(user.id, {});
  revalidatePath("/", "layout");
}
