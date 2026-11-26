// This script is used to verify that the saved Microsoft 365 authentication state can be used to access the Power Pages site without requiring a new login.
// npx playwright test tests/check_auth.spec.ts --project=msedge
import { test, expect } from '@playwright/test';

test('Verify saved Microsoft 365 authentication', async ({ page }) => {
  test.setTimeout(600000); // 10 min
  await page.goto(process.env.M365_PAGE_URL);
  await expect(page).toHaveURL(
    /adelaidemalayalee\.powerappsportals\.com/
  );

  console.log('Power Pages opened using saved authentication state.');
});
