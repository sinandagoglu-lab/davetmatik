import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanParam, isConfigured, sendTemplate, waConfig } from "../lib/whatsappApi";
import { templateParams } from "../lib/sendQueue";

const env = { WHATSAPP_TOKEN: "tok", WHATSAPP_PHONE_NUMBER_ID: "123", WHATSAPP_TEMPLATE: "davet" };
type Call = { url: string; init: RequestInit };
const mockFetch = (status: number, body: unknown, headers: Record<string, string> = {}) => {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
  }) as unknown as typeof fetch;
  return { f, calls };
};

test("whatsappApi: ayar eksikse 'kurulmadı' sayılır ve istek atılmaz", async () => {
  assert.equal(isConfigured({}), false);
  assert.equal(isConfigured({ ...env, WHATSAPP_TEMPLATE: "" }), false, "şablon zorunlu");
  assert.equal(isConfigured({ ...env, WHATSAPP_TOKEN: " " }), false);
  assert.equal(isConfigured(env), true);
  assert.deepEqual(waConfig(env), { token: "tok", phoneId: "123", template: "davet", version: "v21.0", lang: "tr" });
  const { f, calls } = mockFetch(200, {});
  const r = await sendTemplate("905321112233", ["A", "B"], { env: {}, fetch: f });
  assert.equal(r.ok, false);
  assert.equal(calls.length, 0);
});

test("whatsappApi: başarılı şablon gönderimi mesaj kimliğini döner", async () => {
  const { f, calls } = mockFetch(200, { messaging_product: "whatsapp", contacts: [{ wa_id: "905321112233" }], messages: [{ id: "wamid.X1" }] });
  const r = await sendTemplate("+90 532 111 22 33", ["Ali, Ayşe", "https://x/d/s?k=1"], { env: { ...env, WHATSAPP_API_VERSION: "v22.0", WHATSAPP_TEMPLATE_LANG: "tr_TR" }, fetch: f });
  assert.deepEqual(r, { ok: true, id: "wamid.X1" });
  assert.equal(calls[0].url, "https://graph.facebook.com/v22.0/123/messages");
  assert.equal((calls[0].init.headers as Record<string, string>).Authorization, "Bearer tok");
  const body = JSON.parse(String(calls[0].init.body));
  assert.equal(body.to, "905321112233");
  assert.equal(body.type, "template");
  assert.deepEqual(body.template.language, { code: "tr_TR" });
  assert.equal(body.template.name, "davet");
  assert.deepEqual(body.template.components[0].parameters.map((p: { text: string }) => p.text), ["Ali, Ayşe", "https://x/d/s?k=1"]);
});

test("whatsappApi: Graph hatası mesajıyla döner, hız sınırı sayılmaz", async () => {
  const { f } = mockFetch(400, { error: { message: "(#132001) Template name does not exist in the translation", code: 132001, error_data: { details: "template name (davet) does not exist in tr" } } });
  const r = await sendTemplate("905321112233", ["A", "B"], { env, fetch: f });
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(r.code, 132001);
  assert.ok(!r.rateLimited);
  assert.match(r.error, /Template name does not exist/);
  assert.match(r.error, /does not exist in tr/);
});

test("whatsappApi: hız sınırı (130429 / 131056) geri çekilme süresiyle işaretlenir", async () => {
  for (const code of [130429, 131056]) {
    const { f } = mockFetch(400, { error: { message: "Rate limit hit", code } });
    const r = await sendTemplate("905321112233", ["A", "B"], { env, fetch: f });
    assert.equal(r.ok, false);
    if (r.ok) return;
    assert.equal(r.rateLimited, true);
    assert.equal(r.retryAfterMs, 30_000);
  }
  const { f } = mockFetch(429, {}, { "retry-after": "7" });
  const r = await sendTemplate("905321112233", ["A", "B"], { env, fetch: f });
  assert.ok(!r.ok && r.rateLimited && r.retryAfterMs === 7000);
});

test("whatsappApi: ağ hatası ve JSON olmayan cevap çökmeden hata döner", async () => {
  const boom = (async () => { throw new Error("ECONNRESET"); }) as unknown as typeof fetch;
  const r = await sendTemplate("905321112233", ["A", "B"], { env, fetch: boom });
  assert.ok(!r.ok && /ECONNRESET/.test(r.error));
  const html = (async () => new Response("<html>bad gateway</html>", { status: 502 })) as unknown as typeof fetch;
  const r2 = await sendTemplate("905321112233", ["A", "B"], { env, fetch: html });
  assert.ok(!r2.ok && /HTTP 502/.test(r2.error));
});

test("whatsappApi: şablon parametreleri satır sonu içermez; aynı numaradakiler tek mesajda", () => {
  assert.equal(cleanParam("a\nb\t c      d"), "a b c d");
  assert.equal(cleanParam("x".repeat(2000)).length, 900);
  const link = (g: { token: string }) => `https://d/s?k=${g.token}`;
  assert.deepEqual(templateParams([{ name: "Ali", token: "1" }], link), ["Ali", "https://d/s?k=1"]);
  assert.deepEqual(templateParams([{ name: "Ali", token: "1" }, { name: "Ayşe", token: "2" }], link),
    ["Ali, Ayşe", "Ali: https://d/s?k=1 · Ayşe: https://d/s?k=2"]);
});
