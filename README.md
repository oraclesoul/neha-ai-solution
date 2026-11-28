# Neha AI Solution

A lightweight, responsive client landing page in an original illustrated digital forest. No framework, runtime dependencies, API keys, or paid services are required. Playwright is a development-only dependency for real browser validation.

## Local development

Use Node.js 22 or newer:

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Preview at `http://127.0.0.1:4173`. To serve the built site, run `node scripts/serve.mjs --dist`.

## Features

- A midnight-teal forest with warm copper accents and a full-width navbar that anchors the monkey's continuous rope. The guide follows progress, identifies the current section/project and highlights the project being explored.
- Compact introductory directory, larger readable type and work-first project rows. The monkey occupies a reserved gutter, never covering the app links or contact form.
- A persistent header "Pause guide" toggle freezes the monkey and ambient animation. System reduced-motion preferences disable idle swinging, fireflies, parallax and easing, but the guide still directly tracks scrolling. The pause control remains available. Scroll updates do not depend on animation frames, including in throttled/embedded previews.
- Five filterable projects. Web projects open their live sites; Android projects link directly to released APKs, not repository pages.
- Keyboard-accessible project detail dialogs and mobile navigation.
- Email enquiry builder and copy-email/brief actions. The form opens a mail draft; it does not send or store enquiries. Visitors need their own email app to send it.
- Responsive desktop and mobile layouts and project link fallback when JavaScript is disabled.
- Original SVG forest/monkey artwork and CSS product illustrations. These are illustrative previews, not screenshots of the apps.

## Deployment

The [GitHub Actions workflow](.github/workflows/deploy.yml) runs unit tests, builds `dist`, checks the scrolling monkey and responsive layouts in Chromium, and deploys GitHub Pages on every push to `main`. Browser tests cover guide positions, reverse scrolling, filtering, pause/resume, reduced motion, font size thresholds, mobile navigation, contact drafts and overflow at 11 widths from 320px to 1440px.

Enable **Settings > Pages > Source > GitHub Actions**. GitHub Pages on a private repository requires an eligible paid plan; a public repository works on the free plan. The site uses relative asset links so it works at a repository subpath as well as a custom domain.

Only `dist` is published. The contact form has no backend. DM Sans and Manrope load from Google Fonts with local system/Georgia fallbacks if unavailable.

## Updating the portfolio

Edit [projects.js](projects.js) to change names, descriptions and direct live/download URLs. For new projects, add an entry and matching illustration in [app.js](app.js), update filter counts and the no-JavaScript links in [index.html](index.html), and update the five-project test in [tests/site.test.js](tests/site.test.js). The scroll journey discovers rendered project stops automatically, including after filtering or resizing.

The enquiry email is `neha@nehaaisolution.in`. Configure the mailbox with your email provider; static hosting does not create it. Custom domain DNS can be connected later without changing the design.
