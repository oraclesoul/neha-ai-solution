import { test, expect } from '@playwright/test';

async function scrollToStop(page, selector) {
  await page.locator(selector).evaluate(element => {
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - window.innerHeight * .25, behavior: 'instant' });
  });
}

test('Monkey physically follows scrolling through every project and back to the canopy', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const monkey = page.locator('#trail-monkey');
  await expect(monkey).toHaveAttribute('data-stop', 'home');
  let previousProgress = 0;
  let previousTop = await monkey.evaluate(element => element.getBoundingClientRect().top);
  for (const id of ['doodledeck', 'formfit', 'simpleview', 'scanly', 'airwise']) {
    await scrollToStop(page, `#project-${id}`);
    await expect(monkey).toHaveAttribute('data-stop', `project-${id}`);
    await expect(page.locator(`#project-${id}`)).toHaveClass(/on-trail/);
    const progress = Number(await monkey.getAttribute('data-progress'));
    const top = await monkey.evaluate(element => element.getBoundingClientRect().top);
    expect(progress).toBeGreaterThan(previousProgress);
    expect(top).toBeGreaterThan(previousTop);
    previousProgress = progress;
    previousTop = top;
  }
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('#journey-progress')).toHaveText('100%');
  await expect(monkey).toHaveAttribute('data-stop', 'contact');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(monkey).toHaveAttribute('data-progress', '0');
  await expect(monkey).toHaveAttribute('data-stop', 'home');
  expect(errors).toEqual([]);
});

test('Pause freezes the guide; reduced motion removes ambient animation but still tracks scrolling', async ({ page }) => {
  await page.goto('/');
  const monkey = page.locator('#trail-monkey');
  const button = page.locator('#motion-toggle');
  await expect(monkey).toHaveAttribute('data-stop', 'home');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  const pausedTop = await monkey.evaluate(element => element.getBoundingClientRect().top);
  await scrollToStop(page, '#project-scanly');
  await expect(monkey).toHaveAttribute('data-stop', 'project-scanly');
  expect(await monkey.evaluate(element => element.getBoundingClientRect().top)).toBe(pausedTop);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => monkey.evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThan(pausedTop);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(button).toBeEnabled();
  const reducedTop = await monkey.evaluate(element => element.getBoundingClientRect().top);
  await scrollToStop(page, '#project-formfit');
  await expect(monkey).toHaveAttribute('data-stop', 'project-formfit');
  expect(await monkey.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(reducedTop);
  expect(await page.locator('.monkey-swing').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  await button.click();
  const frozenTop = await monkey.evaluate(element => element.getBoundingClientRect().top);
  await scrollToStop(page, '#project-airwise');
  await expect(monkey).toHaveAttribute('data-stop', 'project-airwise');
  expect(await monkey.evaluate(element => element.getBoundingClientRect().top)).toBe(frozenTop);
});

test('Readable mobile and desktop layouts reserve space for the guide, with no horizontal overflow', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 375, 390, 540, 600, 601, 768, 900, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('.header').getBoundingClientRect().bottom - document.querySelector('.trail-rope').getBoundingClientRect().top))).toBeLessThanOrEqual(1);
    const layout = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      headerLeft: document.querySelector('.header').getBoundingClientRect().left,
      headerRight: document.querySelector('.header').getBoundingClientRect().right,
      mainLeft: document.querySelector('main').getBoundingClientRect().left,
      monkeyRight: document.querySelector('#trail-monkey').getBoundingClientRect().right,
      copySizes: [...document.querySelectorAll('.hero-copy>p, .project-info p, .service-card p, .steps p, input, textarea')].map(element => parseFloat(getComputedStyle(element).fontSize))
    }));
    expect(layout.scroll, `Overflow at ${width}px`).toBeLessThanOrEqual(layout.client);
    expect(layout.headerLeft).toBe(0);
    expect(layout.headerRight).toBe(layout.client);
    expect(layout.monkeyRight, `Guide overlaps content at ${width}px`).toBeLessThan(layout.mainLeft);
    expect(Math.min(...layout.copySizes), `Copy too small at ${width}px`).toBeGreaterThanOrEqual(16);
    if (width <= 600) {
      expect(await page.locator('.forest-directory').isVisible()).toBe(false);
      expect(await page.locator('#home').evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(660);
    }
    if (width === 390 || width === 1280) {
      await page.screenshot({ path: `test-results/forest-${width}.png` });
    }
  }
  expect(await page.locator('#home').evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(520);
  expect(await page.locator('#work').evaluate(element => element.getBoundingClientRect().top < document.querySelector('#services').getBoundingClientRect().top)).toBe(true);
});

test('Guide moves with reduced motion enabled on load even when animation frames are unavailable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto('/');
  const monkey = page.locator('#trail-monkey');
  await expect(monkey).toHaveAttribute('data-stop', 'home');
  await expect(page.locator('#motion-toggle')).toBeEnabled();
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed', 'false');
  const initialTop = await monkey.evaluate(element => element.getBoundingClientRect().top);
  await page.mouse.wheel(0, 700);
  await expect.poll(async () => Number(await monkey.getAttribute('data-progress'))).toBeGreaterThan(0);
  await expect.poll(async () => monkey.evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThan(initialTop);
  await scrollToStop(page, '#project-scanly');
  await expect(monkey).toHaveAttribute('data-stop', 'project-scanly');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(monkey).toHaveAttribute('data-progress', '0');
});

test('Filters rebuild journey stops; project dialogs, direct links, mobile navigation and enquiry still work', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.menu-toggle').click();
  await expect(page.locator('#mobile-nav')).toBeVisible();
  await page.locator('#mobile-nav a[href="#work"]').click();
  await expect(page.locator('#mobile-nav')).toBeHidden();
  await page.locator('[data-filter="android"]').click();
  await expect(page.locator('.project-card')).toHaveCount(3);
  await scrollToStop(page, '#project-scanly');
  await expect(page.locator('#trail-monkey')).toHaveAttribute('data-stop', 'project-scanly');
  for (const href of await page.locator('.project-open').evaluateAll(links => links.map(link => link.href))) {
    expect(href).toMatch(/\/releases\/download\/.+\.apk$/);
  }
  await page.locator('[data-project="scanly"]').click();
  await expect(page.locator('#project-dialog')).toBeVisible();
  await expect(page.locator('.download-note')).toContainText('APK');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-project="scanly"]')).toBeFocused();
  await page.locator('[data-filter="web"]').click();
  await expect(page.locator('.project-card')).toHaveCount(2);
  await scrollToStop(page, '#project-formfit');
  await expect(page.locator('#trail-monkey')).toHaveAttribute('data-stop', 'project-formfit');
  await page.locator('[data-service-link="AI automation"]').click();
  await expect(page.locator('#service-select')).toHaveValue('AI automation');
  await page.locator('input[name="name"]').fill('Client & Co');
  await page.locator('input[name="email"]').fill('client@example.com');
  await page.locator('textarea').fill('Connect orders & follow-ups?');
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('#form-status')).toContainText('has not sent your message');
  const draft = await page.locator('#draft-link').getAttribute('href');
  expect(draft).toMatch(/^mailto:neha@nehaaisolution\.in\?/);
  expect(decodeURIComponent(draft)).toContain('Connect orders & follow-ups?');
});
