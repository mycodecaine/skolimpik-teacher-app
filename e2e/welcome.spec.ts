import { expect, test } from '@playwright/test';

test('should show the welcome screen when the app opens', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('heading', { name: 'SportsDay Teacher' })).toBeVisible();
});
