
import { test, expect } from '@playwright/test';

// Testcase 2:
// A logged-in normal user without the Admin role
// should not be able to access the Admin Dashboard.
//
// Run:npx playwright test view_admin_without_admin_role.spec.ts --project=msedge

const BASE_URL = process.env.M365_PAGE_URL;
const ADMIN_DASHBOARD_PATH = '/Admin-Dashboard';
const USER_EMAIL = process.env.POWER_PAGES_TEST_USER_EMAIL;
const USER_PASSWORD = process.env.POWER_PAGES_TEST_USER_PASSWORD;

test.describe('View admin dashboard without admin role', () => {
    test.setTimeout(600000); // 10 min
    test('Normal users without Admin role should be denied access', async ({ page }) => {

        // Sign in use test user accout, don't have admin role
        if (!USER_EMAIL || !USER_PASSWORD) {
            throw new Error('Test user credentials are missing in .env');
        }

        await page.goto(`${BASE_URL}/SignIn`);
        await page.locator('#Username').fill(USER_EMAIL);
        await page.locator('#PasswordValue').fill(USER_PASSWORD);
        await page.locator('#submit-signin-local').click();

        // Verify successful login
        await expect(page.locator('#Username')).toBeHidden({timeout: 5000});

        // Try to access Admin Dashboard
        await page.goto(`${BASE_URL}${ADMIN_DASHBOARD_PATH}`);

        // The page would show "You don’t have access to this", but would stay on the Admin Dashboard URL. 
        // We need to check for this message in the page content.
        const accessDeniedMessage = page.getByText(/You don.t have access to this/i);
        await expect(accessDeniedMessage).toBeVisible({timeout: 15000 });

        const currentUrl = page.url();
        console.log(`Test passed. Normal user was denied access. Final URL: ${currentUrl}`);

    });

});
