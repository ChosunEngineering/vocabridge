// VocaBridge v10.4 — PC 키보드 편의: "/" 검색창 이동, Esc 로 계정·연결 창 닫기.
// 순수 판단 함수는 테스트(tests/unit/v104_responsive.test.mjs), DOM 연결은 vbInitResponsiveKeys().

/** 지금 키 입력이 글자 입력 중인지 (입력칸·편집 영역이면 단축키를 쓰지 않는다). */
export function vbIsTypingTarget(el) {
  if (!el) return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const t = String(el.type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(t);
  }
  return Boolean(el.isContentEditable);
}

/** "/" 를 눌렀을 때 초점을 줄 검색창 id (화면에 보이는 것 중 첫 번째). */
export const VB_SEARCH_TARGET_IDS = ['bank-search-input', 'study-quick-search'];

/** Esc 로 닫을 수 있는 창 (뒤쪽일수록 위에 뜨는 창: 확인 창이 가장 위). */
export const VB_ESC_MODAL_IDS = ['guide-modal', 'passage-modal', 'peer-modal', 'sync-modal', 'print-modal', 'day-range-modal', 'bulk-paste-modal', 'student-modal', 'word-modal', 'assign-modal', 'confirm-modal'];

/** 창 안의 닫기 버튼: id 가 close-/cancel- 로 시작하거나, 글자·이름이 닫기/취소인 버튼. */
export function vbFindModalCloseButton(modal) {
  if (!modal || typeof modal.querySelectorAll !== 'function') return null;
  const btns = Array.from(modal.querySelectorAll('button'));
  return btns.find((b) => /^(close|cancel)-/.test(b.id || ''))
    || btns.find((b) => /^(닫기|취소)$/.test(String(b.textContent || '').trim()) || /닫기|취소/.test(b.getAttribute('aria-label') || ''))
    || null;
}

export function vbShortcutAction(e, typing) {
  if (!e || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === '/' && !typing) return 'focus-search';
  if (e.key === 'Escape') return 'escape';
  return null;
}

export function vbInitResponsiveKeys(doc) {
  const d = doc || document;
  d.addEventListener('keydown', (e) => {
    const action = vbShortcutAction(e, vbIsTypingTarget(d.activeElement));
    if (action === 'focus-search') {
      const el = VB_SEARCH_TARGET_IDS.map((id) => d.getElementById(id)).find((x) => x && x.offsetParent !== null);
      if (!el) return;
      e.preventDefault();
      el.focus();
      if (typeof el.select === 'function') el.select();
    } else if (action === 'escape') {
      // v10.4.1: 열려 있는 창(시험 만들기·단어 편집·인쇄·가이드 등) 중 맨 위 것을 닫는다.
      const open = VB_ESC_MODAL_IDS.map((id) => d.getElementById(id)).filter((m) => m && !m.classList.contains('hidden'));
      const top = open[open.length - 1];
      if (!top) return;
      const btn = vbFindModalCloseButton(top);
      if (btn) { e.preventDefault(); btn.click(); }
    }
  });
}
