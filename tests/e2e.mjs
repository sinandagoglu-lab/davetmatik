// Uçtan uca test: kayıt → kılavuz turu → etkinlik → tasarım → davetliler → WhatsApp → misafir LCV → panel.
// Kullanım: önce uygulamayı başlatın (npm run build && npm start), sonra: BASE_URL=http://localhost:3000 npm run e2e
// Not: Playwright gerekir (npm i -D playwright && npx playwright install chromium).
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const B = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR; // ekran görüntüsü klasörü (isteğe bağlı)
const email = `e2e-${Date.now()}@ornek.com`;
const ok = (m) => console.log("✓", m);
const shot = async (p, name, opts = {}) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png`, ...opts });

// Synthetic background photo so the test needs no fixture files.
async function makePhoto(browser) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 1600 } });
  await p.setContent(`<canvas id=c width=1200 height=1600></canvas><style>body{margin:0}</style><script>
    const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1600);g.addColorStop(0,'#d9a273');g.addColorStop(.55,'#6b3d2a');g.addColorStop(1,'#1d120d');
    x.fillStyle=g;x.fillRect(0,0,1200,1600);let s=5;const r=()=>{s=(s*9301+49297)%233280;return s/233280};
    for(let i=0;i<110;i++){x.globalAlpha=.15+r()*.35;x.fillStyle=['#ffe1a8','#ffd27a','#fff3d6'][i%3];x.beginPath();x.arc(r()*1200,r()*1000,20+r()*80,0,7);x.fill();}
    x.globalAlpha=1;x.fillStyle='#120a07';x.beginPath();x.ellipse(480,1200,130,420,0,0,7);x.fill();x.beginPath();x.ellipse(720,1180,140,440,0,0,7);x.fill();
    x.beginPath();x.arc(480,760,85,0,7);x.fill();x.beginPath();x.arc(720,735,90,0,7);x.fill();</script>`);
  const buf = await p.screenshot({ type: "jpeg", quality: 90 });
  await p.close();
  return buf;
}

/** Walk through a page tour with "İleri" and return the step titles. */
async function walkTour(p, name) {
  const card = p.locator(".tour-card");
  await card.waitFor({ timeout: 5000 });
  const titles = [];
  for (let i = 0; i < 12; i++) {
    titles.push(await card.locator("h3, h4").first().textContent());
    if (i === 1) await shot(p, `kilavuz-${name}`);
    const next = card.locator("button.btn-grad, button.go");
    const label = (await next.textContent()).trim();
    await next.click();
    if (label.startsWith("Anladım")) break;
    await p.waitForTimeout(350);
  }
  await card.waitFor({ state: "detached" });
  return titles;
}

const browser = await chromium.launch();
try {
  const photo = await makePhoto(browser);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());

  // health
  const h = await (await p.request.get(`${B}/api/saglik`)).json();
  assert.equal(h.ok, true); assert.equal(h.schema, h.expected); ok(`sağlık kontrolü (şema v${h.schema})`);

  // register (firm)
  await p.goto(`${B}/kayit?tip=firma`);
  await p.fill("input[name=name]", "Selin Aksoy");
  await p.fill("input[name=company_name]", "Mutlu Gün Organizasyon");
  await p.fill("input[name=email]", email);
  await p.fill("input[name=password]", "gizli1234");
  await p.check("input[name=kvkk]");
  await p.click('button:has-text("Hesabımı oluştur")');
  await p.waitForURL(/panel\/yeni/); ok("kayıt");

  // new-event tour starts automatically, then never again
  const t1 = await walkTour(p, "yeni-etkinlik");
  assert.equal(t1.length, 4); ok(`yeni etkinlik turu (${t1.length} adım)`);
  await p.reload(); await p.waitForTimeout(900);
  assert.equal(await p.locator(".tour-card").count(), 0); ok("tamamlanan tur tekrar açılmıyor");

  // create event
  await p.fill("input[name=client_name]", "Ayşe Yılmaz");
  await p.fill("input[name=name1]", "Ayşe"); await p.fill("input[name=name2]", "Mehmet");
  await p.fill("input[name=date]", "2027-06-12"); await p.fill("input[name=time]", "19:30");
  await p.fill("input[name=place]", "Çırağan Sarayı"); await p.fill("input[name=address]", "Çırağan Cd. No:32, Beşiktaş / İstanbul");
  await p.fill("input[name=family]", "Yılmaz ve Demir Aileleri");
  await p.check("input[name=open_rsvp]");
  await p.click('button:has-text("Kaydet ve davetiyeyi tasarla")');
  await p.waitForURL(/tasarim/);
  const eid = p.url().match(/panel\/(\d+)/)[1];

  // editor tour + design
  const f = p.frameLocator("iframe.editor-frame");
  await f.locator(".tour-card").waitFor({ timeout: 8000 });
  await shot(p, "kilavuz-editor");
  for (let i = 0; i < 5; i++) await f.locator(".tour-card button.go").click();
  assert.equal(await f.locator(".tour-card").count(), 0); ok("düzenleyici turu (5 adım)");
  await f.locator("#photo").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: photo });
  await p.waitForTimeout(600);
  await f.locator("#formats .chip:nth-child(2)").click();
  await f.locator("#save").click();
  await f.locator("#saveState.ok").waitFor({ timeout: 10000 }); ok("tasarım kaydedildi");

  // event dashboard tour
  await p.goto(`${B}/panel/${eid}`);
  const t2 = await walkTour(p, "etkinlik");
  assert.ok(t2.length >= 4); ok(`etkinlik paneli turu (${t2.length} adım)`);

  // guests
  await p.fill("#ekle input[name=name]", "Yılmaz Ailesi"); await p.fill("#ekle input[name=phone]", "0532 111 22 33"); await p.fill("#ekle input[name=max_people]", "4");
  await p.click('#ekle button:has-text("Ekle")'); await p.waitForLoadState();
  await p.click('summary:has-text("Toplu ekle")');
  await p.fill("textarea[name=list]", "Ad\tTelefon\tKişi\nAhmet Kaya\t0544 111 22 33\t2\nZeynep Demir;05051234567;3\nCan Öztürk, 2");
  await p.click('button:has-text("Listeyi ekle")'); await p.waitForURL(/ok=/);
  assert.match(decodeURIComponent(p.url()), /3 davetli eklendi/); ok("toplu ekleme (3 davetli)");

  const csv = await (await p.request.get(`${B}/panel/${eid}/csv`)).text();
  const lines = csv.trim().split("\r\n");
  assert.equal(lines.length, 5);
  const linkOf = (n) => lines.find((l) => l.includes(n)).match(/"(http[^"]+)"$/)[1];
  ok("Excel dışa aktarım");

  await p.goto(`${B}/panel/${eid}?s=tumu&q=Y%C4%B1lmaz`);
  const waHref = await p.locator('a[href*="/wa/"]').first().getAttribute("href");
  const wa = await p.request.get(`${B}${waHref}`, { maxRedirects: 0 });
  assert.equal(wa.status(), 307); assert.match(wa.headers().location, /^https:\/\/wa\.me\/905321112233\?text=Say%C4%B1n/); ok("WhatsApp yönlendirmesi");

  // guest side (phone)
  const m = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  m.on("pageerror", (e) => errors.push(e.message));
  await m.goto(linkOf("Yılmaz"));
  assert.equal((await m.locator(".greet .who").textContent()).trim(), "Yılmaz Ailesi");
  await m.click('label:has-text("Katılıyorum")'); await m.selectOption("select[name=count]", "3");
  await m.fill("textarea[name=note]", "Mutluluklar dileriz!");
  await m.click('button:has-text("Cevabımı gönder")'); await m.waitForURL(/tesekkur/); ok("misafir: katılıyorum (3 kişi)");
  await m.goto(linkOf("Ahmet")); await m.click('label:has-text("Katılamıyorum")'); await m.click('button:has-text("Cevabımı gönder")'); await m.waitForURL(/tesekkur/); ok("misafir: katılamıyorum");
  await m.goto(linkOf("Yılmaz").split("?")[0]);
  await m.fill("input[name=name]", "Burak Tan"); await m.selectOption("select[name=count]", "2");
  await m.click('button:has-text("Cevabımı gönder")'); await m.waitForURL(/tesekkur/); ok("açık LCV ile kayıt");

  // dashboard numbers
  await p.goto(`${B}/panel/${eid}`);
  const stats = await p.$$eval(".stat .n", (e) => e.map((x) => x.textContent));
  assert.deepEqual(stats, ["5", "1", "2", "5"]); ok("panel: 5 kişi geliyor, 1 gelmiyor, 2 bekliyor, 5 davetli");
  await shot(p, "etkinlik-paneli", { fullPage: true });

  // tips can be dismissed and stay dismissed
  const tips = await p.locator(".tip").count();
  assert.ok(tips >= 1);
  await p.locator(".tip button").first().click(); await p.waitForTimeout(300); await p.reload();
  assert.equal(await p.locator(".tip").count(), tips - 1); ok("ipucu kartı kapatılınca kalıcı olarak gizleniyor");

  // help menu restarts tour
  await p.click('[data-tour="help"] button'); await p.click('text=Bu sayfanın turunu başlat');
  await p.locator(".tour-card").waitFor(); await p.keyboard.press("Escape"); ok("Yardım menüsünden tur yeniden başlıyor");

  // manual page
  await p.goto(`${B}/kilavuz`); assert.ok(await p.locator(".manual section").count() >= 7); ok("kullanım kılavuzu sayfası");
  await shot(p, "kilavuz-sayfasi");

  // security
  const anon = await (await browser.newContext()).newPage();
  await anon.goto(`${B}/panel/${eid}`); assert.match(anon.url(), /\/giris$/);
  assert.equal((await anon.request.get(`${B}/api/etkinlik/${eid}`)).status(), 404); ok("giriş yapmadan panel ve API kapalı");

  assert.deepEqual(errors, [], "sayfada JavaScript hatası olmamalı");
  ok("JavaScript hatası yok");
  console.log("\nTüm uçtan uca testler geçti.");
} finally {
  await browser.close();
}
