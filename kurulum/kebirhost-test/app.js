// Davetmatik — Kebirhost Nginx Unit uyumluluk testi.
// Hiçbir paket gerektirmez. Açılışta sunucu bilgilerini "tani.txt" dosyasına yazar
// ve her isteğe aynı raporu düz metin olarak döner.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

function check(name, fn) {
  try { return `${name}: ${fn()}`; } catch (e) { return `${name}: HATA — ${e && e.message}`; }
}

function report() {
  const need = [22, 13];
  const [maj, min] = process.versions.node.split(".").map(Number);
  const nodeOk = maj > need[0] || (maj === need[0] && min >= need[1]);
  const lines = [
    "DAVETMATIK UYUMLULUK TESTI",
    `Zaman: ${new Date().toISOString()}`,
    "",
    `Node.js surumu: ${process.version} → ${nodeOk ? "UYGUN (22.13+)" : "YETERSIZ (22.13+ gerekli)"}`,
    `Platform: ${process.platform} ${process.arch}`,
    check("glibc", () => process.report.getReport().header.glibcVersionRuntime || "yok/bilinmiyor"),
    `Node calistirilabilir dosyasi: ${process.execPath}`,
    `execArgv: ${JSON.stringify(process.execArgv)}`,
    `argv: ${JSON.stringify(process.argv)}`,
    `Calisma klasoru: ${process.cwd()}`,
    `Betik klasoru: ${__dirname}`,
    check("Kullanici (uid)", () => process.getuid()),
    `NODE_PATH: ${process.env.NODE_PATH || "(bos)"}`,
    `Bellek (toplam / bos): ${Math.round(os.totalmem() / 1048576)} MB / ${Math.round(os.freemem() / 1048576)} MB`,
    `Islemci sayisi: ${os.cpus().length}`,
    "",
    check("unit-http modulu", () => require.resolve("unit-http")),
    check("unit-http/loader", () => require.resolve("unit-http/loader")),
    check("node:sqlite", () => {
      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(":memory:");
      const r = db.prepare("select sqlite_version() as v").get();
      db.close();
      return `CALISIYOR (SQLite ${r.v})`;
    }),
    check("Diske yazma (veri klasoru)", () => {
      const dir = path.join(__dirname, "veri-test");
      fs.mkdirSync(dir, { recursive: true });
      const db = new (require("node:sqlite").DatabaseSync)(path.join(dir, "deneme.db"));
      db.exec("PRAGMA journal_mode=WAL; create table if not exists t(x); insert into t values (1);");
      const n = db.prepare("select count(*) as n from t").get().n;
      db.close();
      return `CALISIYOR (${n} kayit)`;
    }),
    `Nginx Unit altinda mi: ${process.env.NXT_UNIT_INIT ? "EVET" : "hayir"}`,
    check("fetch (dis baglanti)", () => typeof fetch === "function" ? "var" : "yok"),
  ];
  return lines.join("\n") + "\n";
}

const text = report();
try { fs.writeFileSync(path.join(__dirname, "tani.txt"), text); } catch { /* yazılamazsa da devam */ }

// Nginx Unit altında (NXT_UNIT_INIT tanımlı) Unit'in http modülü kullanılmalı; yoksa sayfa 503 verir.
let http = require("http");
if (process.env.NXT_UNIT_INIT) {
  try { http = require("unit-http"); } catch { /* rapor tani.txt'de: unit-http bulunamadı */ }
}
http
  .createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end(report() + `\nIstek: ${req.method} ${req.url}\n`);
  })
  .listen(Number(process.env.PORT) || 3000);
