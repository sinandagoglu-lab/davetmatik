import "server-only";
import { db, row, type User } from "../db";

const USER_COLS = "u.id, u.email, u.name, u.account_type, u.company_name, u.phone, u.guide_state";

export const users = {
  emailExists(email: string): boolean {
    return !!db().prepare("SELECT 1 FROM users WHERE email = ?").get(email);
  },

  credentials(email: string) {
    return row<{ id: number; password_hash: string }>(
      db().prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email));
  },

  create(u: { email: string; passwordHash: string; name: string; type: User["account_type"]; company: string | null; phone: string | null }): number {
    const r = db().prepare(
      "INSERT INTO users (email, password_hash, name, account_type, company_name, phone) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(u.email, u.passwordHash, u.name, u.type, u.company, u.phone);
    return Number(r.lastInsertRowid);
  },

  bySession(token: string): User | undefined {
    return row<User>(db().prepare(`SELECT ${USER_COLS} FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ?`).get(token, new Date().toISOString()));
  },

  createSession(token: string, userId: number, expires: Date) {
    db().prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expires.toISOString());
    db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString()); // housekeeping
  },

  deleteSession(token: string) {
    db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
  },

  /** Guide (onboarding) state: which tips were dismissed, which tours finished. */
  guide(user: Pick<User, "guide_state">): Record<string, true> {
    try { return JSON.parse(user.guide_state || "{}"); } catch { return {}; }
  },

  setGuide(userId: number, state: Record<string, true>) {
    db().prepare("UPDATE users SET guide_state = ? WHERE id = ?").run(JSON.stringify(state).slice(0, 4000), userId);
  },
};
