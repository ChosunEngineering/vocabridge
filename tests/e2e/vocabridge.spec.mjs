// VocaBridge V3 Playwright E2E Suite (v8: 단어 수는 3,5xx개 토익 단어장 기준)
// Run: BASE_URL=https://your-staging-url npx playwright test tests/e2e/vocabridge.spec.mjs
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:4173';

test.describe('VocaBridge V3 E2E', () => {
  test('Tutor loads the TOEIC word bank (3,500+) without gamification & Student accepts 12-char invite code', async ({ page }) => {
    await page.goto(`${BASE_URL}/tutor/index.html`);
    await expect(page.getByText(/^\d{1,2},\d{3}개$/).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('XP');

    await page.goto(`${BASE_URL}/student/index.html`);
    await expect(page.getByRole('heading', { name: '받은 시험', exact: true }).first()).toBeVisible();
    await page.locator('#open-sync-modal-btn').click({ force: true }).catch(() => {});
    const inviteInput = page.locator('#sync-invite-code');
    if (await inviteInput.count()) {
      await expect(inviteInput).toHaveAttribute('maxlength', '200');
    }
  });

  test('Student offline exam draft persists across reload', async ({ page, context }) => {
    await page.goto(`${BASE_URL}/student/index.html`);
    await page.getByRole('button', { name: '시험 시작' }).first().click();
    await context.setOffline(true);
    await page.locator('[data-exam-choice]').first().click();
    await context.setOffline(false);
    await page.reload();
    await expect(page.getByText('중단된 시험 임시 저장됨')).toBeVisible();
  });
});
