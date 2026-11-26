
import { test, expect } from '@playwright/test';
import { loginAsNormalUser } from './auth_helpers';


// Testcase 5:
// Normal users without Admin role should not see the "Add photos" button
// on the public Event Highlights page.
//
// Run: npx playwright test view_event_highlights_without_admin_role.spec.ts --project=msedge

const BASE_URL = process.env.M365_PAGE_URL;
const EVENT_HIGHLIGHTS_PATH = '/Event-Highlights/';


test.describe('View Event Highlights without admin role', () => {
    test.setTimeout(600000); // 10 min
    test('Normal users without Admin role should not see the Add photos button', async ({ page }) => {


        if (!BASE_URL) {
            throw new Error('M365_PAGE_URL is missing in .env');
        }

        await loginAsNormalUser(page);

        // Visit the public Event Highlights page
        await page.goto(`${BASE_URL}${EVENT_HIGHLIGHTS_PATH}`);

        await page.waitForLoadState('domcontentloaded');

        
        // Waiting for text "Loading events..." to disappear.
        await page.waitForSelector('text=Loading events...', { state: 'hidden' });

        // Waiting for div with id "galleryGrid" to be visible, and it should contain at least one child div with class "event-card". This is to ensure that the gallery has loaded before we check for the Add photos button.
        await page.waitForSelector('#galleryGrid', { state: 'visible' });
        await page.waitForSelector('#galleryGrid .event-card', { state: 'visible' });


        // Verify that the Add photos button is not visible
        const addPhotosButton = page.getByRole('button', {
            name: 'Add photos',
            exact: true
        });

        await expect(addPhotosButton).toHaveCount(0);

        console.log(
            'Test passed. Normal users without Admin role cannot see the Add photos button.'
        );
    });
});
