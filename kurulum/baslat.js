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

// Nginx Unit altında çalışıyorsak (Unit, uygulamaya NXT_UNIT_INIT verir) Node'un http modülünü
// Unit'inkiyle değiştiren yükleyiciyi kendimiz yükleriz: panelde ek "argüman" gerekmez.
if (process.env.NXT_UNIT_INIT) {
  try {
    // unit-http/loader yalnızca "node --require" ile çalışır; aynı yamayı burada yapıyoruz.
    const { Module } = require("module");
    if (!Module.prototype.require.__unit_loader) {
      const http = require("unit-http/http");
      const original = Module.prototype.require;
      Module.prototype.require = function (id) {
        if (id === "http" || id === "node:http" || id === "unit-http") return http;
        return original.apply(this, arguments);
      };
      Module.prototype.require.__unit_loader = true;
    }
    // unit-http sunucu adresini hep 127.0.0.1:80 bildirir; Next bu adresle kendine istek atar
    // (form/sunucu işlemlerinden sonraki yönlendirme). Bunu sitenin gerçek adresine çeviriyoruz.
    const own = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
    if (own) {
      const t0 = Date.now();
      const fix = setInterval(() => {
        const cur = process.env.__NEXT_PRIVATE_ORIGIN;
        if (cur && cur !== own) process.env.__NEXT_PRIVATE_ORIGIN = own;
        if ((cur && cur !== own) || Date.now() - t0 > 30000) clearInterval(fix);
      }, 25);
      fix.unref();
    }
  } catch (e) {
    try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] unit-http bulunamadı: ${e && e.message}\n`); } catch {}
    throw e;
  }
}

require("./server.js");
