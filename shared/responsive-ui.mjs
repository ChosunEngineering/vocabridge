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
      const m = d.getElementById('sync-modal');
      if (m && !m.classList.contains('hidden')) {
        const close = d.getElementById('close-sync-modal');
        if (close) { e.preventDefault(); close.click(); }
      }
    }
  });
}
