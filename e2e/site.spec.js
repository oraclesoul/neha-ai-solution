import { test, expect } from '@playwright/test';

test('Website remains centered, readable and free of the scroll guide at every screen size', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#trail-monkey, .trail-rope, .vine-journey, #journey-progress')).toHaveCount(0);
  await expect(page.locator('.project-card')).toHaveCount(6);
  await expect(page.locator('[data-filter="all"] span')).toHaveText('6');
  await expect(page.locator('[data-filter="web"] span')).toHaveText('3');
  await expect(page.locator('#project-count')).toHaveText("6 things we've brought to life");
  const palettes = await page.locator('.project-card').evaluateAll(cards => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    function rgb(color) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    }
    return cards.map(card => {
      const style = getComputedStyle(card);
      return {
        station: rgb(style.getPropertyValue('--station-color')),
        tile: rgb(style.backgroundColor),
        preview: rgb(getComputedStyle(card.querySelector('.project-preview')).backgroundColor)
      };
    });
  });
  expect(new Set(palettes.map(palette => palette.preview.join(','))).size).toBe(6);
  for (const palette of palettes) {
    for (let channel = 0; channel < 3; channel++) {
      expect(Math.abs(palette.preview[channel] - (palette.station[channel] * .18 + 255 * .82))).toBeLessThan(2);
      expect(Math.abs(palette.tile[channel] - (palette.station[channel] * .08 + 255 * .92))).toBeLessThan(2);
    }
  }
  for (const width of [320, 375, 390, 540, 600, 601, 768, 900, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => {
      const main = document.querySelector('main').getBoundingClientRect();
      return {
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        left: main.left,
        right: document.documentElement.clientWidth - main.right,
        copySizes: [...document.querySelectorAll('.hero-copy>p, .project-info p, .service-card p, .steps p, input, textarea')].map(element => parseFloat(getComputedStyle(element).fontSize))
      };
    });
    expect(layout.scroll, `Overflow at ${width}px`).toBeLessThanOrEqual(layout.client);
    expect(Math.abs(layout.left - layout.right), `Off-center content at ${width}px`).toBeLessThan(1);
    expect(Math.min(...layout.copySizes)).toBeGreaterThanOrEqual(16);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(page.locator('#contact')).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  expect(errors).toEqual([]);
});

test('Railway decoration controls and reduced motion still work', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('#motion-toggle');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.sky-clouds i').first().evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
  expect(await page.locator('.train-steam i').first().evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
  expect(await page.locator('.robot-contact').evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await page.locator('.sky-clouds i').first().evaluate(element => getComputedStyle(element).animationPlayState)).toBe('running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('.sky-clouds i').first().evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  expect(await page.locator('.train-steam i').first().evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  expect(await page.locator('.robot-contact').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});

test('Contact robot repeats its full left-right-left patrol within mobile and desktop bounds', async ({ page }) => {
  await page.goto('/');
  const robot = page.locator('.robot-contact');
  await expect(robot).toHaveAttribute('href', '#contact');
  const initialLeft = await robot.evaluate(element => element.getBoundingClientRect().left);
  await expect.poll(() => robot.evaluate(element => element.getBoundingClientRect().left)).toBeGreaterThan(initialLeft + 4);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const patrol = await robot.evaluate(element => {
      const animation = element.getAnimations().find(item => item.animationName === 'robot-patrol');
      const timing = animation.effect.getTiming();
      animation.pause();
      const points = [0, .5, 1, 1.5, 2].map(iteration => {
        animation.currentTime = timing.duration * iteration;
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, bottom: rect.bottom };
      });
      return { direction: timing.direction, infinite: timing.iterations === Infinity, points, clientWidth: document.documentElement.clientWidth };
    });
    expect(patrol.direction).toBe('alternate');
    expect(patrol.infinite).toBe(true);
    expect(patrol.points[1].left).toBeGreaterThan(patrol.points[0].left);
    expect(patrol.points[2].left).toBeGreaterThan(patrol.points[1].left);
    expect(patrol.points[3].left).toBeLessThan(patrol.points[2].left);
    expect(patrol.points[4].left).toBeCloseTo(patrol.points[0].left, 1);
    for (const point of patrol.points) {
      expect(point.left).toBeGreaterThanOrEqual(0);
      expect(point.right).toBeLessThanOrEqual(patrol.clientWidth);
      expect(point.bottom).toBeLessThan(844);
    }
  }
});

test('Train follows actual scrolling through every station and stays on its rails at mobile and desktop sizes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.forest-world, .fireflies')).toHaveCount(0);
  await expect(page.locator('#journey-train')).toBeVisible();
  await expect(page.locator('.station-sign span')).toHaveText(['01', '02', '03', '04', '05', '06']);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    let previousPosition = -1;
    for (const id of ['papertrail', 'doodledeck', 'formfit', 'simpleview', 'scanly', 'airwise']) {
      await page.evaluate(projectId => {
        const card = document.querySelector(`#project-${projectId}`).getBoundingClientRect();
        const headerHeight = document.querySelector('.header').getBoundingClientRect().height;
        const focusLine = headerHeight + (innerHeight - headerHeight) * .45;
        window.scrollTo({ top: scrollY + card.top + card.height / 2 - focusLine, behavior: 'instant' });
      }, id);
      await expect(page.locator(`#project-${id}`)).toHaveAttribute('aria-current', 'step');
      await expect(page.locator('#station-status')).toHaveText(`Now arriving: ${await page.locator(`#project-${id} h3`).textContent()}`);
      await expect.poll(() => page.evaluate(projectId => {
        const train = document.querySelector('#journey-train').getBoundingClientRect();
        const station = document.querySelector(`#project-${projectId}`).getBoundingClientRect();
        return Math.abs(train.top + train.height / 2 - station.top - station.height / 2);
      }, id), { message: `Train alignment at ${id}, ${width}px` }).toBeLessThan(2);
      const geometry = await page.evaluate(projectId => {
        const train = document.querySelector('#journey-train');
        const trainRect = train.getBoundingClientRect();
        const track = document.querySelector('.rail-track').getBoundingClientRect();
        const card = document.querySelector(`#project-${projectId}`).getBoundingClientRect();
        return {
          position: parseFloat(train.style.top),
          trainX: trainRect.left + trainRect.width / 2,
          trackX: track.left + track.width / 2,
          trainY: trainRect.top + trainRect.height / 2,
          stationY: card.top + card.height / 2,
          left: trainRect.left, right: trainRect.right,
          screen: document.documentElement.clientWidth
        };
      }, id);
      expect(geometry.position).toBeGreaterThan(previousPosition);
      expect(Math.abs(geometry.trainX - geometry.trackX)).toBeLessThan(1);
      expect(Math.abs(geometry.trainY - geometry.stationY)).toBeLessThan(2);
      expect(geometry.left).toBeGreaterThanOrEqual(0);
      expect(geometry.right).toBeLessThanOrEqual(geometry.screen);
      previousPosition = geometry.position;
      if (id === 'doodledeck' && [390, 1440].includes(width)) {
        await page.screenshot({ path: `test-results/railway-${width}.png` });
      }
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('#project-papertrail')).toHaveAttribute('aria-current', 'step');
    expect(await page.locator('#journey-train').evaluate(element => parseFloat(element.style.top))).toBeLessThan(previousPosition);
  }
});

test('Train route recalculates after filtering and tracks scrolling with paused or reduced decorations', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-filter="android"]').click();
  await expect(page.locator('.station-sign span')).toHaveText(['04', '05', '06']);
  await expect(page.locator('#project-simpleview')).toHaveAttribute('aria-current', 'step');
  await page.locator('#motion-toggle').click();
  for (const reduced of [false, true]) {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    const before = await page.locator('#journey-train').evaluate(element => parseFloat(element.style.top));
    await page.locator('#project-airwise').scrollIntoViewIfNeeded();
    await expect(page.locator('#project-airwise')).toHaveAttribute('aria-current', 'step');
    expect(await page.locator('#journey-train').evaluate(element => parseFloat(element.style.top))).toBeGreaterThan(before);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('#project-simpleview')).toHaveAttribute('aria-current', 'step');
  }
  await page.locator('[data-filter="web"]').click();
  await expect(page.locator('.station-sign span')).toHaveText(['01', '02', '03']);
  await page.locator('[data-filter="all"]').click();
  await expect(page.locator('.station-sign')).toHaveCount(6);
});

test('Robot pauses for interaction and opens contact by pointer and keyboard', async ({ page }) => {
  await page.goto('/');
  const robot = page.locator('.robot-contact');
  await robot.hover({ force: true });
  expect(await robot.evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
  await robot.click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeFocused();
  await page.goto('/');
  await robot.focus();
  expect(await robot.evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(robot).toBeVisible();
  expect(await robot.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  await robot.click();
  await expect(page).toHaveURL(/#contact$/);
});

test('Project filters, direct links, dialogs, mobile navigation and contact enquiry are preserved', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.menu-toggle').click();
  await expect(page.locator('#mobile-nav')).toBeVisible();
  await page.locator('#mobile-nav a[href="#work"]').click();
  await expect(page.locator('#mobile-nav')).toBeHidden();
  await page.locator('[data-filter="android"]').click();
  await expect(page.locator('.project-card')).toHaveCount(3);
  for (const href of await page.locator('.project-open').evaluateAll(links => links.map(link => link.href))) {
    expect(href).toMatch(/\/releases\/download\/.+\.apk$/);
  }
  await page.locator('[data-project="scanly"]').click();
  await expect(page.locator('#project-dialog')).toBeVisible();
  await expect(page.locator('.download-note')).toContainText('APK');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-project="scanly"]')).toBeFocused();
  await page.locator('[data-filter="web"]').click();
  await expect(page.locator('.project-card')).toHaveCount(3);
  await expect(page.locator('#project-count')).toHaveText("3 things we've brought to life");
  expect(await page.locator('.project-open').evaluateAll(links => links.map(link => link.href))).toEqual(['https://papertrail-oraclesoul.pages.dev/', 'https://doodledeck.pages.dev/', 'https://formfit-photo.pages.dev/']);
  await expect(page.locator('#project-papertrail h3')).toHaveText('Papertrail');
  await expect(page.locator('#project-papertrail .mini-browser')).toContainText('Ask your documents');
  await page.locator('[data-project="papertrail"]').click();
  await expect(page.locator('#dialog-title')).toHaveText('Papertrail');
  await expect(page.locator('#dialog-content ul')).toContainText('Optional on-device AI');
  await expect(page.locator('#dialog-content .download-note')).toContainText('initial model download');
  await expect(page.locator('#dialog-content a')).toHaveAttribute('href', 'https://papertrail-oraclesoul.pages.dev');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-project="papertrail"]')).toBeFocused();
  await page.locator('[data-filter="all"]').click();
  await expect(page.locator('.project-card')).toHaveCount(6);
  await page.locator('[data-service-link="AI automation"]').click();
  await expect(page.locator('#service-select')).toHaveValue('AI automation');
  let enquiry;
  await page.route('https://formsubmit.co/ajax/neha@nehaaisolution.in', async route => {
    enquiry = route.request().postDataJSON();
    await route.fulfill({ json: { success: 'true', message: 'Form submitted successfully.' } });
  });
  await page.locator('input[name="name"]').fill('Client & Co');
  await page.locator('input[name="email"]').fill('client@example.com');
  await page.locator('textarea').fill('Connect orders & follow-ups?');
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('#form-status')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#form-status')).toContainText('submitted to our email service');
  expect(enquiry).toMatchObject({ name: 'Client & Co', email: 'client@example.com', service: 'AI automation', message: 'Connect orders & follow-ups?', _subject: 'Project enquiry: AI automation' });
  await expect(page.locator('#email-fallback')).toBeHidden();
  await expect(page.locator('input[name="name"]')).toHaveValue('');
});
