import { test, expect } from '@playwright/test';


// Testcase: Try to access the admin dashboard page directly without logging in. 
// The expectation is that it shouldn't be accessible and should redirect straight to the login page.
// Run test: npx playwright test view_admin_without_login.spec.ts --project=msedge

const BASE_URL = process.env.POWER_PAGES_SITE_URL;
const ADMIN_DASHBOARD_PATH = '/Admin-Dashboard';

test.describe('View admin dashboard without login', () => {

  test.use({ storageState: { cookies: [], origins: [] } });
  test('Users who aren\'t logged in should be redirected to the login page when they try to access the Admin Dashboard', 
    async ({ page }) => {
        await page.goto(`${BASE_URL}${ADMIN_DASHBOARD_PATH}`);
        await page.waitForURL(/SignIn|login\.microsoftonline\.com|b2clogin\.com/i, { timeout: 15000 });
        const currentUrl = page.url();
        expect(currentUrl).not.toContain(ADMIN_DASHBOARD_PATH);
        // expect(currentUrl).toContain(encodeURIComponent(ADMIN_DASHBOARD_PATH));
        console.log(`Anonymous user access to the backend test passed. Final URL: ${currentUrl}`);
    });

});