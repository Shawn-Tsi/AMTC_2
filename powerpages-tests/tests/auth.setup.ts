// This script is used to authenticate Microsoft 365 and save the authentication state to a file for later use in tests.
// The login file saved at: .auth-state.json
import { test, expect } from '@playwright/test';
test('Authenticate Microsoft 365', async ({ page }) => {
  test.setTimeout(600000); // 10 min


  // Try to view the power page.
  // If successful, it means the user is already logged in and the authentication state can be saved.
  // If not, it will redirect to the Microsoft 365 login page, and we will perform the login steps.
  await page.goto(process.env.M365_PAGE_URL)

  // If can see the text "Event highlights", it means the user is already logged in and the authentication state can be saved.
  const isLoggedIn = await page.getByText(/Event highlights/i).isVisible();
  // const needsLogin = new URL(page.url()).hostname.includes('login.microsoftonline.com')
  if (!isLoggedIn) {
    await page.goto('https://login.microsoftonline.com/')
    await page.getByRole('heading', { name: 'Sign in' }).click()
    await page.getByPlaceholder('Email, phone, or Skype').fill(process.env.M365_USERNAME)
    await page.getByRole('button', { name: 'Next' }).click()
  
    await page.getByPlaceholder('Password').fill(process.env.M365_PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    // await page.locator('#idBtn_Back').click() // Stay alive: No
    await page.locator('#idSIButton9').click() // Stay alive: Yes
    await page.goto(process.env.M365_PAGE_URL)
  }
  await expect(page).toHaveURL(/adelaidemalayalee\.powerappsportals\.com/);
  
  await page.context().storageState({
    path: '.auth-state.json'
  });

  console.log('Microsoft 365 authentication successful.');
});
