import "server-only";
import fs from "node:fs";
import path from "node:path";
import { UPLOAD_DIR } from "./db";

/**
 * File storage for invitation images and background photos. Everything goes through
 * this module, so moving to object storage (S3, R2, Supabase Storage) later only
 * means changing these functions.
 */
const file = (name: string) => path.join(UPLOAD_DIR, name);
const invitation = (eventId: number) => file(`${eventId}.png`);
const photo = (eventId: number) => file(`${eventId}-photo.jpg`);

function read(p: string): Buffer | null {
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

const POSTER_NAME = /^[a-z0-9-]+\.(jpg|png|webp)$/;
const posterPath = (eventId: number, name: string) => file(`${eventId}-afis-${name}`);

/** Detect a real image from its first bytes; returns the file extension or null. */
export function imageExt(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

export const storage = {
  saveInvitation: (eventId: number, png: Buffer) => fs.writeFileSync(invitation(eventId), png),
  readInvitation: (eventId: number) => read(invitation(eventId)),
  savePhoto: (eventId: number, jpg: Buffer) => fs.writeFileSync(photo(eventId), jpg),
  readPhoto: (eventId: number) => read(photo(eventId)),
  deletePhoto: (eventId: number) => fs.rmSync(photo(eventId), { force: true }),
  /** Category prize posters ("afiş"). name is e.g. "k2-1a2b3c.jpg". */
  savePoster(eventId: number, name: string, data: Buffer) {
    if (!POSTER_NAME.test(name)) throw new Error("Geçersiz afiş adı");
    fs.writeFileSync(posterPath(eventId, name), data);
  },
  readPoster: (eventId: number, name: string) => (POSTER_NAME.test(name) ? read(posterPath(eventId, name)) : null),
  deletePoster: (eventId: number, name: string) => { if (POSTER_NAME.test(name)) fs.rmSync(posterPath(eventId, name), { force: true }); },
  deleteEventFiles(eventId: number) {
    fs.rmSync(invitation(eventId), { force: true });
    fs.rmSync(photo(eventId), { force: true });
    for (const f of fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : []) {
      if (f.startsWith(`${eventId}-afis-`)) fs.rmSync(file(f), { force: true });
    }
  },
};
