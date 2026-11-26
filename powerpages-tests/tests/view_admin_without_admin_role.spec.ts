
import { test, expect } from '@playwright/test';
import { loginAsNormalUser } from './auth_helpers';


// Testcase 2:
// A logged-in normal user without the Admin role
// should not be able to access the Admin Dashboard.
//
// Run:npx playwright test view_admin_without_admin_role.spec.ts --project=msedge

const BASE_URL = process.env.M365_PAGE_URL;
const ADMIN_DASHBOARD_PATH = '/Admin-Dashboard';

test.describe('View admin dashboard without admin role', () => {
    test.setTimeout(600000); // 10 min
    test('Normal users without Admin role should be denied access', async ({ page }) => {

        await loginAsNormalUser(page);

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
