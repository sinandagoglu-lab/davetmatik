/**
 * Optional fully automatic sending through the OFFICIAL WhatsApp Business Cloud API (Meta Graph API).
 *
 * Configuration comes only from environment variables (never stored in the DB):
 *   WHATSAPP_TOKEN            permanent / system-user access token
 *   WHATSAPP_PHONE_NUMBER_ID  sender phone number id (from Meta's WhatsApp Manager)
 *   WHATSAPP_TEMPLATE         name of an APPROVED message template (required: business-initiated
 *                             messages outside the 24-hour window must be templates)
 *   WHATSAPP_TEMPLATE_LANG    template language code, default "tr"
 *   WHATSAPP_API_VERSION      Graph API version, default DEFAULT_VERSION
 *
 * The template body must have two parameters: {{1}} = guest name(s), {{2}} = personal link(s).
 * Without all three required variables the feature is "not configured" and the app falls back to
 * the manual wa.me flow. No unofficial WhatsApp automation is used anywhere.
 *
 * Pure apart from fetch, which is injectable — unit tested in tests/whatsappApi.test.ts.
 */

export const DEFAULT_VERSION = "v21.0";
/** Graph error codes meaning "slow down" (throughput / pair rate limit). */
export const RATE_LIMIT_CODES = [130429, 131056, 4, 80007];

type Env = Record<string, string | undefined>;
export type WaConfig = { token: string; phoneId: string; version: string; template: string; lang: string };
export type SendResult =
  | { ok: true; id: string }
  | { ok: false; error: string; code?: number; rateLimited?: boolean; retryAfterMs?: number };

export function waConfig(env: Env = process.env): WaConfig | null {
  const token = env.WHATSAPP_TOKEN?.trim();
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const template = env.WHATSAPP_TEMPLATE?.trim();
  if (!token || !phoneId || !template) return null;
  return {
    token, phoneId, template,
    version: env.WHATSAPP_API_VERSION?.trim() || DEFAULT_VERSION,
    lang: env.WHATSAPP_TEMPLATE_LANG?.trim() || "tr",
  };
}

export function isConfigured(env: Env = process.env): boolean {
  return waConfig(env) !== null;
}

/** Template text parameters may not contain newlines/tabs or more than 4 consecutive spaces. */
export function cleanParam(s: string, max = 900): string {
  const t = s.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

type GraphError = { message?: string; code?: number; error_subcode?: number; error_data?: { details?: string } };

export async function sendTemplate(
  to: string, params: string[],
  opts: { env?: Env; fetch?: typeof fetch } = {},
): Promise<SendResult> {
  const cfg = waConfig(opts.env);
  if (!cfg) return { ok: false, error: "WhatsApp Business API ayarlanmamış." };
  const doFetch = opts.fetch ?? fetch;
  const url = `https://graph.facebook.com/${cfg.version}/${encodeURIComponent(cfg.phoneId)}/messages`;
  const body = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: to.replace(/\D/g, ""),
    type: "template",
    template: {
      name: cfg.template,
      language: { code: cfg.lang },
      components: params.length
        ? [{ type: "body", parameters: params.map((p) => ({ type: "text", text: cleanParam(p) || "-" })) }]
        : [],
    },
  };
  let res: Response;
  try {
    res = await doFetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    return { ok: false, error: `Bağlantı hatası: WhatsApp sunucusuna ulaşılamadı (${(e as Error).message})` };
  }
  let data: { messages?: { id?: string }[]; error?: GraphError } = {};
  try { data = await res.json(); } catch { /* non-JSON body */ }

  const id = data.messages?.[0]?.id;
  if (res.ok && id) return { ok: true, id };

  const err = data.error ?? {};
  const code = err.code;
  const rateLimited = res.status === 429 || (code !== undefined && RATE_LIMIT_CODES.includes(code));
  const retryHeader = Number(res.headers.get("retry-after"));
  const detail = err.error_data?.details;
  const msg = rateLimited
    ? "WhatsApp gönderim hızı sınırına ulaşıldı, biraz bekleniyor."
    : [err.message || `HTTP ${res.status}`, detail && detail !== err.message ? detail : null].filter(Boolean).join(" — ");
  return {
    ok: false, error: msg, code,
    ...(rateLimited ? { rateLimited: true, retryAfterMs: retryHeader > 0 ? retryHeader * 1000 : 30_000 } : {}),
  };
}
