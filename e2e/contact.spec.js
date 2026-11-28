import { test, expect } from '@playwright/test';

const endpoint = 'https://formsubmit.co/ajax/neha@nehaaisolution.in';

async function fillEnquiry(page) {
  await page.goto('/');
  await page.locator('input[name="name"]').fill('Client & Co');
  await page.locator('input[name="email"]').fill('client@example.com');
  await page.locator('textarea[name="message"]').fill('Connect orders & follow-ups?');
}

test('Sending locks the form, prevents duplicate submissions and accepts boolean confirmation', async ({ page }) => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let requests = 0;
  await page.route(endpoint, async route => {
    requests++;
    await pending;
    await route.fulfill({ json: { success: true } });
  });
  await fillEnquiry(page);
  const button = page.locator('#send-enquiry');
  await button.click();
  await expect.poll(() => requests).toBe(1);
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('Sending enquiry...');
  await expect(page.locator('#enquiry-form')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('input[name="name"]')).toBeDisabled();
  await page.locator('#enquiry-form').dispatchEvent('submit');
  release();
  await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'success');
  expect(requests).toBe(1);
  await expect(button).toBeEnabled();
  await expect(button).toContainText('Send enquiry');
  await expect(page.locator('#enquiry-form')).toHaveAttribute('aria-busy', 'false');
});

for (const failure of ['http', 'activation', 'invalid-json', 'missing-confirmation', 'network']) {
  test(`${failure} failure preserves the enquiry and offers an explicit retry and email fallback`, async ({ page }) => {
    let requests = 0;
    await page.route(endpoint, async route => {
      requests++;
      if (requests > 1) return route.fulfill({ json: { success: 'true' } });
      if (failure === 'network') return route.abort('failed');
      if (failure === 'http') return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
      if (failure === 'invalid-json') return route.fulfill({ contentType: 'text/html', body: '<html>Error</html>' });
      if (failure === 'activation') return route.fulfill({ json: { success: 'false', message: 'Please activate your form.' } });
      return route.fulfill({ json: { message: 'No confirmation' } });
    });
    await fillEnquiry(page);
    await page.locator('#send-enquiry').click();
    await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'error');
    await expect(page.locator('#form-status')).toContainText('could not confirm');
    await expect(page.locator('#email-fallback')).toBeVisible();
    await expect(page.locator('input[name="name"]')).toHaveValue('Client & Co');
    await expect(page.locator('input[name="name"]')).toBeEnabled();
    await expect(page.locator('textarea')).toHaveValue('Connect orders & follow-ups?');
    const draft = await page.locator('#draft-link').getAttribute('href');
    expect(draft).toMatch(/^mailto:neha@nehaaisolution\.in\?/);
    expect(decodeURIComponent(draft)).toContain('Connect orders & follow-ups?');
    await page.locator('#send-enquiry').click();
    await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'success');
    expect(requests).toBe(2);
    await expect(page.locator('#email-fallback')).toBeHidden();
  });
}

test('A stalled request times out after 20 seconds without losing the enquiry', async ({ page }) => {
  test.setTimeout(35000);
  await page.route(endpoint, () => {});
  await fillEnquiry(page);
  const started = Date.now();
  await page.locator('#send-enquiry').click();
  await expect(page.locator('#form-status')).toContainText('took too long', { timeout: 25000 });
  expect(Date.now() - started).toBeGreaterThanOrEqual(19500);
  await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#send-enquiry')).toBeEnabled();
  await expect(page.locator('textarea')).toHaveValue('Connect orders & follow-ups?');
});

test('Whitespace and honeypot entries are rejected without contacting the email service', async ({ page }) => {
  let requests = 0;
  await page.route(endpoint, route => {
    requests++;
    return route.fulfill({ json: { success: true } });
  });
  await fillEnquiry(page);
  await page.locator('input[name="name"]').fill('   ');
  await page.locator('#send-enquiry').click();
  await expect(page.locator('#form-status')).toContainText('not just spaces');
  await page.locator('input[name="name"]').fill('Client & Co');
  await page.locator('input[name="_honey"]').evaluate(element => { element.value = 'bot'; });
  await page.locator('#send-enquiry').click();
  await expect(page.locator('#form-status')).toContainText('could not validate');
  expect(requests).toBe(0);
});

test('Blocked AJAX requests offer a native FormSubmit submission with the original enquiry', async ({ page }) => {
  await page.route(endpoint, route => route.abort('failed'));
  let enquiry;
  await page.route('https://formsubmit.co/neha@nehaaisolution.in', async route => {
    enquiry = new URLSearchParams(route.request().postData());
    await route.fulfill({ contentType: 'text/html', body: '<p>Complete your security check</p>' });
  });
  await fillEnquiry(page);
  await page.locator('#send-enquiry').click();
  await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'error');
  await page.locator('#secure-submit').click();
  await expect(page.locator('body')).toContainText('Complete your security check');
  expect(enquiry.get('name')).toBe('Client & Co');
  expect(enquiry.get('email')).toBe('client@example.com');
  expect(enquiry.get('message')).toBe('Connect orders & follow-ups?');
});

test('Without JavaScript the form still posts to FormSubmit rather than an email app', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    let enquiry;
    await page.route('https://formsubmit.co/neha@nehaaisolution.in', async route => {
      enquiry = new URLSearchParams(route.request().postData());
      await route.fulfill({ contentType: 'text/html', body: '<p>Enquiry received</p>' });
    });
    await fillEnquiry(page);
    await page.locator('#send-enquiry').click();
    await expect(page.locator('body')).toContainText('Enquiry received');
    expect(enquiry.get('name')).toBe('Client & Co');
    expect(enquiry.get('email')).toBe('client@example.com');
    expect(enquiry.get('message')).toBe('Connect orders & follow-ups?');
  } finally {
    await context.close();
  }
});
