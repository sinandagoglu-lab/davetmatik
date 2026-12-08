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

export const storage = {
  saveInvitation: (eventId: number, png: Buffer) => fs.writeFileSync(invitation(eventId), png),
  readInvitation: (eventId: number) => read(invitation(eventId)),
  savePhoto: (eventId: number, jpg: Buffer) => fs.writeFileSync(photo(eventId), jpg),
  readPhoto: (eventId: number) => read(photo(eventId)),
  deletePhoto: (eventId: number) => fs.rmSync(photo(eventId), { force: true }),
  deleteEventFiles(eventId: number) {
    fs.rmSync(invitation(eventId), { force: true });
    fs.rmSync(photo(eventId), { force: true });
  },
};
