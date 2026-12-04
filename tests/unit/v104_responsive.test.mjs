import test from 'node:test';
import assert from 'node:assert/strict';
import { vbIsTypingTarget, vbShortcutAction } from '../../shared/responsive-ui.mjs';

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
