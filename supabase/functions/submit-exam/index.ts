// VocaBridge V2 — Hardened Server-Verified Exam Grading Edge Function (P0-B + Gate-1 Atomic Tx)
// v8: 토익 Part 5 문법 문항(qType 'grammar') 채점 + 학습 리포트(progress_report) 저장
// 2026-12-26: 정답은 exam_answer_keys 에서 서버 권한으로 읽는다. 학생 기기는 가려진 문항 번호(q1, q2 …)로 답을 보낸다.
//          마이그레이션 013 을 적용하기 전에도, 되돌린 뒤에도 그대로 동작한다. (docs/exam-answer-protection.md)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const ALLOWED_QTYPES = new Set(['meaning', 'collocation', 'spelling', 'listening', 'paraphrase', 'grammar']);
const GRAMMAR_UNIT_RE = /^g\d{1,3}$/;
const GRAMMAR_KEY_RE = /^g\d{1,3}:\d{1,4}$/;

interface ServerExamItem {
  itemId: string;
  wordId: string;
  qType: string;
  acceptableAnswers: string[];
  word: string;
  meaning: string;
  unitId?: string;
  exp?: string;
}

const toCount = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));

// 학생 기기가 보낸 학습 리포트는 숫자·단원 코드만 남기고 버린다 (클라이언트 sanitizeLearningReport와 같은 규칙).
function sanitizeProgressReport(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, max = 1e6) => Math.min(max, toCount(v));
  const vocab = (r.vocab && typeof r.vocab === 'object' ? r.vocab : {}) as Record<string, unknown>;
  const g = (r.grammar && typeof r.grammar === 'object' ? r.grammar : null) as Record<string, unknown> | null;
  const units = g && Array.isArray(g.units)
    ? (g.units as Array<Record<string, unknown>>).slice(0, 64)
      .filter((u) => u && GRAMMAR_UNIT_RE.test(String(u.u)))
      .map((u) => {
        const n = num(u.n, 1e5);
        return { u: String(u.u), n, c: Math.min(n, num(u.c, 1e5)), m: num(u.m, 999), s: num(u.s, 999), t: num(u.t, 999) };
      })
    : [];
  const today = (r.today && typeof r.today === 'object' ? r.today : null) as Record<string, unknown> | null;
  return {
    v: 8,
    at: Number(r.at) > 0 ? Number(r.at) : 0,
    vocab: { studied: num(vocab.studied), due: num(vocab.due), solid: num(vocab.solid), leeches: num(vocab.leeches) },
    grammar: g ? { units, wrong: num(g.wrong, 1e4), due: num(g.due, 1e4), at: Number(g.at) > 0 ? Number(g.at) : 0 } : null,
    today: today ? { newWords: num(today.newWords, 1e4), reviews: num(today.reviews, 1e4), grammar: num(today.grammar, 1e4) } : null
  };
}

function normalizeAns(v: unknown, caseInsensitive: boolean): string {
  const s = String(v ?? '').trim().replace(/\s+/g, ' ');
  return caseInsensitive ? s.toLowerCase() : s;
}

function validateServerItems(raw: unknown): ServerExamItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200) return null;
  const seenIds = new Set<string>();
  const out: ServerExamItem[] = [];
  for (const row of raw as Array<Record<string, unknown>>) {
    const itemId = String(row.itemId ?? '').trim();
    const wordId = String(row.wordId ?? '').trim();
    const qType = String(row.qType ?? '').trim();
    const acc = Array.isArray(row.acceptableAnswers)
      ? row.acceptableAnswers.map(a => String(a ?? '').trim()).filter(Boolean)
      : [];
    if (!itemId || !wordId || seenIds.has(itemId) || !ALLOWED_QTYPES.has(qType) || acc.length === 0) {
      return null;
    }
    // 문법 문항: 문항 키는 'g단원:번호', 단원 코드는 'g단원'
    let unitId = '';
    if (qType === 'grammar') {
      unitId = String(row.unitId ?? wordId.split(':')[0]).trim();
      if (!GRAMMAR_KEY_RE.test(wordId) || !GRAMMAR_UNIT_RE.test(unitId)) return null;
    }
    seenIds.add(itemId);
    const item: ServerExamItem = {
      itemId,
      wordId,
      qType,
      acceptableAnswers: acc,
      word: String(row.word ?? ''),
      meaning: String(row.meaning ?? '')
    };
    if (qType === 'grammar') {
      item.unitId = unitId;
      item.exp = String(row.exp ?? '').slice(0, 600);
    }
    out.push(item);
  }
  return out;
}

// 학생이 보낸 답 한 개를 찾는다. 가려진 번호(q1)와 예전 화면이 쓰는 원래 번호(item-1-w12)를 모두 받는다.
function findSubmitted<T>(submitted: Map<string, T>, itemId: string, index: number): T | undefined {
  return submitted.get(itemId) ?? submitted.get(`q${index + 1}`);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return Response.json({ error: 'Missing bearer token' }, { status: 401, headers: corsHeaders });
  }

  const rawText = await req.text();
  if (rawText.length > 200_000) {
    return Response.json({ error: 'Payload too large' }, { status: 413, headers: corsHeaders });
  }
  let body: Record<string, unknown>;
  try { body = JSON.parse(rawText); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400, headers: corsHeaders }); }

  const assignmentId = String(body.assignment_id ?? '');
  const submitted = body.answers;
  if (!assignmentId || !Array.isArray(submitted) || submitted.length === 0 || submitted.length > 200) {
    return Response.json({ error: 'Valid assignment_id and answers[] required' }, { status: 400, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) {
    return Response.json({ error: 'Invalid or expired session' }, { status: 401, headers: corsHeaders });
  }
  const userId = userData.user.id;

  const { data: assignment, error: asgErr } = await userClient
    .from('assignments')
    .select('id, student_id, student_name, title, pass_score, exam_items_snapshot, status')
    .eq('id', assignmentId)
    .single();

  if (asgErr || !assignment) {
    return Response.json({ error: 'Assignment not found or access denied' }, { status: 403, headers: corsHeaders });
  }
  if (!['assigned', 'in_progress'].includes(assignment.status)) {
    return Response.json({ error: 'Assignment is no longer open for submission' }, { status: 409, headers: corsHeaders });
  }

  // Strictly require valid server-stored exam items (zero guesswork fallback!)
  // 013 적용 전이거나 되돌린 뒤에는 assignments 에 정답이 든 문항이 그대로 있다.
  // 가려져 있으면 정답 표에서 서버 권한으로 원래 문항을 읽는다.
  const adminClient = createClient(supabaseUrl, serviceKey);
  let serverItems = validateServerItems(assignment.exam_items_snapshot);
  if (!serverItems) {
    const { data: keyRow, error: keyErr } = await adminClient
      .from('exam_answer_keys')
      .select('items')
      .eq('assignment_id', assignment.id)
      .maybeSingle();
    if (keyErr) {
      // 앱이 답안을 보관했다가 다시 보내도록 5xx 로 답한다.
      console.error('exam_answer_keys read failed:', keyErr.message);
      return Response.json({ error: 'Unable to read answer key' }, { status: 503, headers: corsHeaders });
    }
    serverItems = validateServerItems(keyRow?.items);
  }
  if (!serverItems) {
    return Response.json({ error: 'Assignment snapshot is missing or invalid' }, { status: 422, headers: corsHeaders });
  }
  if (submitted.length !== serverItems.length) {
    return Response.json({ error: `Answer count mismatch: expected ${serverItems.length}` }, { status: 400, headers: corsHeaders });
  }

  const submittedMap = new Map<string, { userAns: string; latencySec: number | null }>();
  for (const row of submitted as Array<Record<string, unknown>>) {
    const key = String(row.itemId ?? '').trim();
    if (!key || submittedMap.has(key)) {
      return Response.json({ error: 'Duplicate or missing itemId in submission' }, { status: 400, headers: corsHeaders });
    }
    const ansStr = String(row.userAns ?? '').slice(0, 200);
    const lat = typeof row.latencySec === 'number' && Number.isFinite(row.latencySec) && row.latencySec >= 0 && row.latencySec <= 3600
      ? Math.round(row.latencySec * 10) / 10
      : null;
    submittedMap.set(key, { userAns: ansStr, latencySec: lat });
  }

  let correctCount = 0;
  const wrongWordIds: string[] = [];
  const verifiedDetails = [];
  for (const [index, item] of serverItems.entries()) {
    const sub = findSubmitted(submittedMap, item.itemId, index);
    if (!sub) {
      return Response.json({ error: `Missing answer for item ${item.itemId}` }, { status: 400, headers: corsHeaders });
    }
    const ci = item.qType === 'spelling' || item.qType === 'collocation' || item.qType === 'paraphrase';
    const normUser = normalizeAns(sub.userAns, ci);
    const normExpectedSet = new Set(item.acceptableAnswers.map(a => normalizeAns(a, ci)).filter(Boolean));
    const isCorrect = normUser.length > 0 && normExpectedSet.has(normUser);
    if (isCorrect) correctCount += 1;
    else wrongWordIds.push(item.wordId);
    verifiedDetails.push({
      itemId: item.itemId,
      wordId: item.wordId,
      word: item.word,
      meaning: item.meaning,
      qType: item.qType,
      userAns: sub.userAns.trim() || '(미응답)',
      correctAnswer: item.acceptableAnswers[0],
      isCorrect,
      latencySec: sub.latencySec,
      hesitant: Boolean(isCorrect && sub.latencySec !== null && sub.latencySec >= 8.0),
      ...(item.qType === 'grammar' ? { unitId: item.unitId, exp: item.exp } : {})
    });
  }

  const total = serverItems.length;
  const score = Math.round((correctCount / total) * 100);
  const passed = score >= (assignment.pass_score ?? 80);
  const tabLeaveCount = Number.isInteger(body.tab_leave_count) && Number(body.tab_leave_count) >= 0 && Number(body.tab_leave_count) <= 999
    ? Number(body.tab_leave_count)
    : 0;
  const avgLatency = typeof body.avg_latency_sec === 'number' && Number.isFinite(body.avg_latency_sec) && body.avg_latency_sec >= 0 && body.avg_latency_sec <= 3600
    ? Math.round(body.avg_latency_sec * 10) / 10
    : null;
  // Server-generated deterministic idempotency key (never trusts client key)
  const serverIdempKey = `res:${assignment.id}:${userId}`;

  const { data: txData, error: txErr } = await adminClient.rpc('submit_exam_result_tx', {
    p_assignment_id: assignment.id,
    p_student_id: assignment.student_id,
    p_student_auth_id: userId,
    p_student_name: assignment.student_name,
    p_title: assignment.title,
    p_total: total,
    p_correct_count: correctCount,
    p_score: score,
    p_passed: passed,
    p_tab_leave_count: tabLeaveCount,
    p_avg_latency_sec: avgLatency,
    p_hesitant_word_ids: verifiedDetails.filter(d => d.hesitant).map(d => d.wordId),
    p_wrong_word_ids: wrongWordIds,
    p_details: verifiedDetails,
    p_idempotency_key: serverIdempKey
  });

  if (txErr) {
    console.error('submit_exam_result_tx failed:', txErr.message);
    return Response.json({ error: 'Unable to record exam submission' }, { status: 500, headers: corsHeaders });
  }

  // v8: 학습 리포트(어휘 복습 현황 · 문법 단원별 정답률)는 채점과 별개로 붙인다. 실패해도 제출은 성공으로 둔다.
  const report = sanitizeProgressReport(body.progress_report);
  const tx = (txData ?? {}) as Record<string, unknown>;
  if (report && tx.result_id && tx.duplicate === false && JSON.stringify(report).length <= 16_000) {
    const { error: repErr } = await adminClient
      .from('exam_results')
      .update({ progress_report: report })
      .eq('id', tx.result_id)
      .eq('student_auth_id', userId);
    if (repErr) console.error('progress_report update failed:', repErr.message);
  }

  return Response.json(txData ?? { ok: true, score, passed }, { status: 200, headers: corsHeaders });
});
