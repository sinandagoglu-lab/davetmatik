// Davetmatik başlatıcı — paylaşımlı hosting (Nginx Unit / Passenger) ve SSH'sız kurulumlar için.
// Ortam değişkeni tanımlanamayan panellerde ayarlar bu klasördeki "ayarlar.env" dosyasından okunur.
// Panelde başlangıç dosyası (Betik / Executable) olarak bu dosyayı gösterin.
"use strict";
const fs = require("fs");
const path = require("path");

const dir = __dirname;
process.chdir(dir);

// ayarlar.env: her satır ANAHTAR=değer; # ile başlayan satırlar yorum. Zaten tanımlı değişkenleri ezmez.
try {
  for (const line of fs.readFileSync(path.join(dir, "ayarlar.env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
} catch { /* ayarlar.env yoksa varsayılanlar kullanılır */ }

process.env.NODE_ENV ??= "production";
process.env.DAVETMATIK_DATA_DIR ??= path.join(dir, "veri");
process.env.HOSTNAME ??= "127.0.0.1";
process.env.PORT ??= "3000";
fs.mkdirSync(process.env.DAVETMATIK_DATA_DIR, { recursive: true });

// Başlangıç hatalarını panelden okunabilsin diye dosyaya da yaz.
const logFile = path.join(process.env.DAVETMATIK_DATA_DIR, "baslatma-hatasi.txt");
process.on("uncaughtException", (e) => {
  try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${e && e.stack || e}\n`); } catch {}
  throw e;
});

require("./server.js");
