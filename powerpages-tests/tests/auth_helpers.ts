
import { expect, Page } from '@playwright/test';

// Login as a normal Power Pages user without Admin role
export async function loginAsNormalUser(page: Page) {
    const BASE_URL = process.env.M365_PAGE_URL;
    const USER_EMAIL = process.env.POWER_PAGES_TEST_USER_EMAIL;
    const USER_PASSWORD = process.env.POWER_PAGES_TEST_USER_PASSWORD;

    if (!BASE_URL) {
        throw new Error('M365_PAGE_URL is missing in .env');
    }

    if (!USER_EMAIL || !USER_PASSWORD) {
        throw new Error('Test user credentials are missing in .env');
    }

    await page.goto(`${BASE_URL}/SignIn`);

    await page.locator('#Username').fill(USER_EMAIL);
    await page.locator('#PasswordValue').fill(USER_PASSWORD);
    await page.locator('#submit-signin-local').click();

    // Verify successful login
    await expect(page.locator('#Username')).toBeHidden({
        timeout: 15000
    });

    console.log(`Normal user logged in: ${USER_EMAIL}`);
}
