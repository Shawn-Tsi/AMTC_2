
import { test, expect } from '@playwright/test';

// Testcase 4:
// Anonymous users should not see the "Add photos" button
// on the public Event Highlights page.
//
// Run: npx playwright test view_event_highlights_without_login.spec.ts --project=msedge

const BASE_URL = process.env.M365_PAGE_URL;
const EVENT_HIGHLIGHTS_PATH = '/Event-Highlights/';

test.describe('View Event Highlights without login', () => {
    test('Anonymous users should not see the Add photos button', async ({ page }) => {

        if (!BASE_URL) {
            throw new Error('M365_PAGE_URL is missing in .env');
        }

        // Clear authentication state to simulate an anonymous user
        await page.context().clearCookies();

        // Visit the public Event Highlights page
        await page.goto(`${BASE_URL}${EVENT_HIGHLIGHTS_PATH}`);

        await page.waitForLoadState('domcontentloaded');

        // Verify that the Add photos button is not visible
        const addPhotosButton = page.getByRole('button', {
            name: 'Add photos',
            exact: true
        });

        await expect(addPhotosButton).toHaveCount(0);

        console.log(
            'Test passed. Anonymous users cannot see the Add photos button.'
        );
    });
});
