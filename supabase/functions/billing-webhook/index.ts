// VocaBridge V2 — Hardened Billing Webhook (HMAC-SHA256 + Replay Window + Atomic DB Tx RPC)
// v8: 서명 대상 = `${x-webhook-timestamp}.${원문 body}` — 타임스탬프를 바꿔 끼운 재전송(replay)을 막는다.
//     이전 방식(body만 서명)은 BILLING_WEBHOOK_ALLOW_LEGACY_SIG=1 일 때만 임시로 받는다.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const PLAN_LIMITS: Record<string, number> = {
  free: 3,
  tutor_basic: 15,
  tutor_pro: 50,
  academy: 300
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function verifyHmacSha256(secret: string, payload: string, sigHex: string): Promise<boolean> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const computed = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, '0')).join('');
  if (computed.length !== sigHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ sigHex.toLowerCase().charCodeAt(i);
  return diff === 0;
}

function webhookSignedPayload(ts: string, rawBody: string): string {
  return `${ts}.${rawBody}`;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const webhookSecret = Deno.env.get('BILLING_WEBHOOK_SECRET') ?? '';
  const sig = req.headers.get('x-webhook-signature') ?? '';
  const tsHeader = req.headers.get('x-webhook-timestamp') ?? '';
  const rawBody = await req.text();

  // Mandatory replay protection (5-minute window)
  const tsSec = Number(tsHeader);
  if (!tsHeader || !Number.isFinite(tsSec) || Math.abs(Date.now() / 1000 - tsSec) > 300) {
    return Response.json({ error: 'Missing or expired webhook timestamp' }, { status: 401 });
  }

  const allowLegacy = Deno.env.get('BILLING_WEBHOOK_ALLOW_LEGACY_SIG') === '1';
  const sigOk = Boolean(webhookSecret) && (
    (await verifyHmacSha256(webhookSecret, webhookSignedPayload(tsHeader, rawBody), sig)) ||
    (allowLegacy && (await verifyHmacSha256(webhookSecret, rawBody, sig)))
  );
  if (!sigOk) {
    return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let evt: Record<string, unknown>;
  try { evt = JSON.parse(rawBody); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const eventId = String(evt.id ?? '').trim();
  const tutorId = String(evt.tutor_id ?? '').trim();
  const planCode = String(evt.plan_code ?? '').trim();
  const status = String(evt.status ?? '').trim();
  const provider = String(evt.provider ?? 'pg').trim();
  const eventType = String(evt.type ?? 'subscription.updated').trim();
  const subId = evt.subscription_id != null ? String(evt.subscription_id).trim() : null;
  const periodEndRaw = evt.current_period_end != null ? String(evt.current_period_end).trim() : null;
  const periodEndValid = periodEndRaw === null || (!Number.isNaN(Date.parse(periodEndRaw)) && periodEndRaw.length <= 64);

  if (
    !eventId || eventId.length > 128 ||
    !UUID_RE.test(tutorId) ||
    !PLAN_LIMITS[planCode] ||
    !['active', 'past_due', 'cancelled', 'expired'].includes(status) ||
    !provider || provider.length > 64 ||
    !eventType || eventType.length > 100 ||
    (subId !== null && subId.length > 128) ||
    !periodEndValid
  ) {
    return Response.json({ error: 'Invalid webhook payload schema' }, { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  // Single atomic DB transaction: dedup + upsert roll back together on any failure!
  const { data, error } = await supabase.rpc('process_billing_webhook_tx', {
    p_event_id: eventId,
    p_provider: provider,
    p_event_type: eventType,
    p_tutor_id: tutorId,
    p_plan_code: planCode,
    p_status: status,
    p_student_limit: PLAN_LIMITS[planCode],
    p_period_end: periodEndRaw,
    p_provider_sub_id: subId
  });

  if (error) {
    return Response.json({ error: 'Webhook transaction failed (safe to retry)', code: 'WEBHOOK_TX_FAILED' }, { status: 500 });
  }
  return Response.json(data ?? { ok: true }, { status: 200 });
});
