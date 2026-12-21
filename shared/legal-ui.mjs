// VocaBridge v11.4 — 약관 동의 · 법적 고지 UI (모달)
// 단일 원본: 수정 후 `npm run sync` 로 tutor/student index.html 에 주입된다.
//  - 로그인 전: 이용약관·개인정보처리방침 동의 + 만 14세 미만 법정대리인 동의를 받는다.
//  - 동의 결과는 기기(localStorage)에 남기고, 로그인 후 서버(user_consents)에도 기록한다.
//  - 문서 본문은 shared/legal-content.mjs 가 단일 원본이다.
import { VB_LEGAL_TERMS_VERSION, VB_LEGAL_PRIVACY_VERSION, VB_LEGAL_EFFECTIVE_DATE, vbLegalTitle, vbLegalSectionsHtml } from './legal-content.mjs';

export const VB_LEGAL_CONSENT_KEY = 'vocabridge_legal_consent_v1';
export const VB_LEGAL_CONSENT_TTL_DAYS = 365;

export function vbLegalConsentStore() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch (e) {
    return null;
  }
}

export function vbLegalLoadConsent() {
  const store = vbLegalConsentStore();
  if (!store) return null;
  try {
    const raw = store.getItem(VB_LEGAL_CONSENT_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return null;
    if (obj.termsVersion !== VB_LEGAL_TERMS_VERSION || obj.privacyVersion !== VB_LEGAL_PRIVACY_VERSION) return null;
    if (obj.ageOver14 !== true && obj.guardianConsent !== true) return null;
    if (!obj.agreedAt) return null;
    return obj;
  } catch (e) {
    return null;
  }
}

export function vbLegalHasConsent() {
  return Boolean(vbLegalLoadConsent());
}

export function vbLegalSaveConsent(fields) {
  const store = vbLegalConsentStore();
  const now = Date.now();
  const record = {
    termsVersion: VB_LEGAL_TERMS_VERSION,
    privacyVersion: VB_LEGAL_PRIVACY_VERSION,
    ageOver14: fields && fields.ageOver14 === true,
    guardianConsent: fields && fields.guardianConsent === true,
    guardianName: String((fields && fields.guardianName) || '').slice(0, 40),
    agreedAt: now,
    agreedAtLabel: new Date(now).toISOString()
  };
  try { if (store) store.setItem(VB_LEGAL_CONSENT_KEY, JSON.stringify(record)); } catch (e) {}
  return record;
}

export function vbLegalMarkSynced(at, forUserId) {
  const store = vbLegalConsentStore();
  const rec = vbLegalLoadConsent();
  if (!store || !rec) return null;
  const next = Object.assign({}, rec, { syncedAt: at || Date.now() });
  if (forUserId) next.syncedFor = String(forUserId);
  else delete next.syncedFor;
  try { store.setItem(VB_LEGAL_CONSENT_KEY, JSON.stringify(next)); } catch (e) {}
  return next;
}

/** 동의 기록을 서버 user_consents 에 남긴다 (로그인 상태에서만). 실패해도 앱 사용은 막지 않는다. */
export async function vbLegalSyncConsent(cfg) {
  const conf = cfg || (typeof state !== 'undefined' && state && state.cloudSync ? state.cloudSync : null);
  const rec = vbLegalLoadConsent();
  if (!conf || !conf.url || !conf.accessToken || !rec) return { ok: false, skipped: true };
  try {
    const res = await fetch(`${String(conf.url).replace(/\/+$/, '')}/rest/v1/rpc/record_consent`, {
      method: 'POST',
      headers: { apikey: conf.anonKey || '', Authorization: `Bearer ${conf.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_terms_version: rec.termsVersion,
        p_privacy_version: rec.privacyVersion,
        p_age_over_14: rec.ageOver14 === true,
        p_guardian_consent: rec.guardianConsent === true,
        p_guardian_name: rec.guardianName || null
      })
    });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json().catch(() => ({}));
    vbLegalMarkSynced(Date.now(), conf.userId || '');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: String(e && e.message) };
  }
}

/**
 * v11.6.1 (M3): 로컬 동의 기록이 서버(user_consents)로 아직 전송되지 않았는지 판단한다.
 * - syncedAt 이 없으면 미동기화(루트의 1.5초 제한으로 끊겼을 수 있음).
 * - 다른 계정으로 동기화한 기록(syncedFor 불일치)도 다시 보낸다.
 */
export function vbLegalConsentNeedsSync(conf, rec) {
  const r = rec === undefined ? vbLegalLoadConsent() : rec;
  if (!conf || !conf.url || !conf.accessToken || !r) return false;
  if (!r.syncedAt) return true;
  if (conf.userId && r.syncedFor && String(r.syncedFor) !== String(conf.userId)) return true;
  return false;
}

/**
 * v11.6.1 (M3): 앱 부팅 시 미동기화 동의 기록을 백그라운드로 재시도한다.
 * 성공하면 vbLegalSyncConsent 안에서 syncedAt(과 syncedFor)을 기록한다.
 */
export async function vbLegalSyncConsentIfNeeded(cfg) {
  const conf = cfg || (typeof state !== 'undefined' && state && state.cloudSync ? state.cloudSync : null);
  if (!vbLegalConsentNeedsSync(conf)) return { ok: false, skipped: true };
  return vbLegalSyncConsent(conf);
}

function vbLegalEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 앱에 심는 약관 모달 + 동의 게이트 마크업 */
export function vbLegalRootHtml() {
  return `
    <div class="vb-legal-overlay" id="vb-legal-overlay" hidden>
      <div class="vb-legal-dialog" role="dialog" aria-modal="true" aria-labelledby="vb-legal-title" tabindex="-1">
        <div class="vb-legal-head">
          <h2 id="vb-legal-title">이용약관</h2>
          <button type="button" class="vb-legal-x" data-vb-legal-close aria-label="닫기">×</button>
        </div>
        <div class="vb-legal-tabs" role="tablist">
          <button type="button" role="tab" data-vb-legal-tab="terms" aria-selected="true">이용약관</button>
          <button type="button" role="tab" data-vb-legal-tab="privacy" aria-selected="false">개인정보처리방침</button>
        </div>
        <div class="vb-legal-body" id="vb-legal-body"></div>
        <div class="vb-legal-foot">
          <span>버전 약관 ${vbLegalEsc(VB_LEGAL_TERMS_VERSION)} · 개인정보 ${vbLegalEsc(VB_LEGAL_PRIVACY_VERSION)} · 시행 ${vbLegalEsc(VB_LEGAL_EFFECTIVE_DATE)}</span>
          <button type="button" class="vb-legal-primary" data-vb-legal-close>확인</button>
        </div>
      </div>
    </div>
    <div class="vb-legal-overlay" id="vb-consent-overlay" hidden>
      <div class="vb-legal-dialog" role="dialog" aria-modal="true" aria-labelledby="vb-consent-title" tabindex="-1">
        <div class="vb-legal-head">
          <h2 id="vb-consent-title">시작하기 전에 확인해 주세요</h2>
          <button type="button" class="vb-legal-x" data-vb-consent-close aria-label="닫기">×</button>
        </div>
        <div class="vb-legal-body vb-consent-body">
          <p class="vb-consent-lead">로그인하면 학습 기록이 계정에 저장되고, 선생님·학생 앱 사이에서 시험과 결과가 오갑니다. 아래 내용을 확인하고 동의해 주세요.</p>
          <label class="vb-consent-row">
            <input type="checkbox" id="vb-consent-terms" />
            <span><b>(필수)</b> <button type="button" class="vb-legal-link" data-vb-legal="terms">이용약관</button> 및 <button type="button" class="vb-legal-link" data-vb-legal="privacy">개인정보처리방침</button>에 동의합니다.</span>
          </label>
          <fieldset class="vb-consent-age">
            <legend>나이 확인 <b>(필수)</b></legend>
            <label><input type="radio" name="vb-consent-age" value="over14" /> 만 14세 이상입니다.</label>
            <label><input type="radio" name="vb-consent-age" value="under14" /> 만 14세 미만입니다.</label>
          </fieldset>
          <div class="vb-consent-guardian" id="vb-consent-guardian" hidden>
            <label class="vb-consent-row">
              <input type="checkbox" id="vb-consent-guardian-agree" />
              <span><b>(필수)</b> 법정대리인(보호자)의 동의를 받았습니다.</span>
            </label>
            <label class="vb-consent-field" for="vb-consent-guardian-name">법정대리인 이름·관계 (예: 김보호 · 모)</label>
            <input type="text" id="vb-consent-guardian-name" maxlength="40" autocomplete="off" placeholder="김보호 · 모" />
          </div>
          <p class="vb-consent-error" id="vb-consent-error" role="alert" hidden></p>
        </div>
        <div class="vb-legal-foot">
          <button type="button" class="vb-legal-ghost" data-vb-consent-close>나중에</button>
          <button type="button" class="vb-legal-primary" id="vb-consent-agree">동의하고 계속</button>
        </div>
      </div>
    </div>`;
}

let vbLegalUiState = { mounted: false, pending: null, doc: 'terms', legalReturnFocus: null, consentReturnFocus: null };

function vbLegalOverlayOpenId(id) {
  const el = vbLegalEl(id);
  return Boolean(el && !el.hidden);
}

function vbLegalFocusEl(el) {
  try { if (el && typeof el.focus === 'function') el.focus(); } catch (e) {}
}

/** Esc 한 번에 최상단 약관·동의 창 하나만 닫는다. 닫았으면 true. */
export function vbLegalEscapeCloseTop() {
  if (vbLegalOverlayOpenId('vb-legal-overlay')) { vbLegalClose(); return true; }
  if (vbLegalOverlayOpenId('vb-consent-overlay')) { vbLegalCloseConsent(); return true; }
  return false;
}

export function vbLegalIsMounted() {
  return Boolean(vbLegalUiState.mounted);
}

function vbLegalEl(id) {
  if (typeof document === 'undefined') return null;
  return document.getElementById(id);
}

export function vbLegalOpen(kind) {
  const overlay = vbLegalEl('vb-legal-overlay');
  if (!overlay) return;
  if (overlay.hidden && typeof document !== 'undefined') vbLegalUiState.legalReturnFocus = document.activeElement;
  const doc = kind === 'privacy' ? 'privacy' : 'terms';
  vbLegalUiState.doc = doc;
  const title = vbLegalEl('vb-legal-title');
  if (title) title.textContent = vbLegalTitle(doc);
  const body = vbLegalEl('vb-legal-body');
  if (body) body.innerHTML = vbLegalSectionsHtml(doc);
  overlay.querySelectorAll('[data-vb-legal-tab]').forEach((btn) => {
    btn.setAttribute('aria-selected', btn.getAttribute('data-vb-legal-tab') === doc ? 'true' : 'false');
  });
  overlay.hidden = false;
  overlay.classList.add('on');
  vbLegalFocusEl(overlay.querySelector('.vb-legal-dialog'));
}

export function vbLegalClose() {
  const overlay = vbLegalEl('vb-legal-overlay');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true; overlay.classList.remove('on');
  const back = vbLegalUiState.legalReturnFocus;
  vbLegalUiState.legalReturnFocus = null;
  if (back && (!document.contains || document.contains(back))) vbLegalFocusEl(back);
}

export function vbLegalOpenConsent() {
  const overlay = vbLegalEl('vb-consent-overlay');
  if (!overlay) return;
  if (overlay.hidden && typeof document !== 'undefined') vbLegalUiState.consentReturnFocus = document.activeElement;
  overlay.hidden = false;
  overlay.classList.add('on');
  vbLegalRefreshConsentButton();
  vbLegalFocusEl(overlay.querySelector('.vb-legal-dialog'));
}

export function vbLegalCloseConsent() {
  const overlay = vbLegalEl('vb-consent-overlay');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true; overlay.classList.remove('on');
  const back = vbLegalUiState.consentReturnFocus;
  vbLegalUiState.consentReturnFocus = null;
  if (back && (!document.contains || document.contains(back))) vbLegalFocusEl(back);
}

function vbLegalConsentFormValid() {
  const terms = vbLegalEl('vb-consent-terms');
  const age = document.querySelector ? document.querySelector('input[name="vb-consent-age"]:checked') : null;
  if (!terms || !terms.checked || !age) return false;
  if (age.value === 'over14') return true;
  const g = vbLegalEl('vb-consent-guardian-agree');
  const name = vbLegalEl('vb-consent-guardian-name');
  return Boolean(g && g.checked && name && name.value.trim().length >= 2);
}

function vbLegalRefreshConsentButton() {
  const btn = vbLegalEl('vb-consent-agree');
  if (!btn) return;
  btn.disabled = !vbLegalConsentFormValid();
}

/**
 * 로그인 전에 동의를 확보한다.
 * 동의가 있으면 true 를 돌려주고, 없으면 동의 창을 띄운 뒤 false 를 돌려준다.
 * @param {Function} onAgree 동의를 마치면 실행할 콜백(로그인 시작 등)
 */
export function vbLegalEnsureConsent(onAgree) {
  if (vbLegalHasConsent()) return true;
  vbLegalUiState.pending = typeof onAgree === 'function' ? onAgree : null;
  vbLegalOpenConsent();
  return false;
}

function vbLegalCompleteConsent() {
  if (!vbLegalConsentFormValid()) {
    const err = vbLegalEl('vb-consent-error');
    if (err) { err.hidden = false; err.textContent = '필수 항목을 모두 확인해 주세요.'; }
    return null;
  }
  const age = document.querySelector('input[name="vb-consent-age"]:checked');
  const g = vbLegalEl('vb-consent-guardian-agree');
  const name = vbLegalEl('vb-consent-guardian-name');
  const rec = vbLegalSaveConsent({
    ageOver14: age && age.value === 'over14',
    guardianConsent: Boolean(g && g.checked),
    guardianName: name ? name.value.trim() : ''
  });
  vbLegalCloseConsent();
  const pending = vbLegalUiState.pending;
  vbLegalUiState.pending = null;
  if (typeof pending === 'function') {
    try { pending(); } catch (e) {}
  }
  if (typeof vbLegalSyncConsent === 'function') vbLegalSyncConsent();
  return rec;
}

/** 동의 게이트·문서 모달을 DOM 에 붙이고 이벤트를 연결한다. 한 번만 실행된다. */
export function vbLegalMount() {
  if (typeof document === 'undefined' || vbLegalUiState.mounted) return;
  if (!document.getElementById('vb-legal-overlay')) {
    const host = document.createElement('div');
    host.id = 'vb-legal-root';
    host.innerHTML = vbLegalRootHtml();
    document.body.appendChild(host);
  }
  vbLegalUiState.mounted = true;

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!target || !target.closest) return;
    const docBtn = target.closest('[data-vb-legal]');
    if (docBtn) {
      e.preventDefault();
      vbLegalOpen(docBtn.getAttribute('data-vb-legal'));
      return;
    }
    const tab = target.closest('[data-vb-legal-tab]');
    if (tab) { vbLegalOpen(tab.getAttribute('data-vb-legal-tab')); return; }
    if (target.closest('[data-vb-legal-close]')) { vbLegalClose(); return; }
    if (target.closest('[data-vb-consent-close]')) { vbLegalCloseConsent(); return; }
    if (target.id === 'vb-consent-agree') { vbLegalCompleteConsent(); return; }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.name === 'vb-consent-age') {
      const box = vbLegalEl('vb-consent-guardian');
      if (box) box.hidden = t.value !== 'under14';
    }
    vbLegalRefreshConsentButton();
  });
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'vb-consent-guardian-name') vbLegalRefreshConsentButton();
  });
  // v11.5.2: Esc는 최상단 약관·동의 창 하나만 닫는다. 아래의 일반 모달(sync-modal 등)은 그대로 둔다.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (vbLegalEscapeCloseTop()) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  const body = vbLegalEl('vb-legal-body');
  if (body) body.innerHTML = vbLegalSectionsHtml('terms');
  vbLegalRefreshConsentButton();
}

// 앱 스크립트가 DOM 을 만든 뒤 자동으로 붙인다.
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', vbLegalMount);
  } else {
    setTimeout(vbLegalMount, 0);
  }
}
