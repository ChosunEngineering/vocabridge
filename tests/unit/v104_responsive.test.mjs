import test from 'node:test';
import assert from 'node:assert/strict';
import { vbIsTypingTarget, vbShortcutAction, vbFindModalCloseButton } from '../../shared/responsive-ui.mjs';

test('typing targets: text inputs, textarea, select, contenteditable', () => {
  assert.equal(vbIsTypingTarget({ tagName: 'INPUT', type: 'search' }), true);
  assert.equal(vbIsTypingTarget({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(vbIsTypingTarget({ tagName: 'TEXTAREA' }), true);
  assert.equal(vbIsTypingTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(vbIsTypingTarget({ tagName: 'BUTTON' }), false);
  assert.equal(vbIsTypingTarget(null), false);
});

test('"/" focuses search only when not typing; Esc always; modifiers/IME ignored', () => {
  assert.equal(vbShortcutAction({ key: '/' }, false), 'focus-search');
  assert.equal(vbShortcutAction({ key: '/' }, true), null);
  assert.equal(vbShortcutAction({ key: 'Escape' }, true), 'escape');
  assert.equal(vbShortcutAction({ key: '/', ctrlKey: true }, false), null);
  assert.equal(vbShortcutAction({ key: '/', isComposing: true }, false), null);
});

test('Esc finds close/cancel button inside a modal', () => {
  const mk = (id, text, aria) => ({ id, textContent: text, getAttribute: (k) => (k === 'aria-label' ? aria || null : null) });
  const modal = (btns) => ({ querySelectorAll: () => btns });
  assert.equal(vbFindModalCloseButton(modal([mk('x', '저장'), mk('cancel-assign-modal', '취소')])).id, 'cancel-assign-modal');
  assert.equal(vbFindModalCloseButton(modal([mk('', '확인'), mk('', '취소')])).textContent, '취소');
  assert.equal(vbFindModalCloseButton(modal([mk('', '', '창 닫기')])).getAttribute('aria-label'), '창 닫기');
  assert.equal(vbFindModalCloseButton(modal([mk('', '삭제')])), null);
});
