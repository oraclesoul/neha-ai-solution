# Neha AI Solution

A lightweight, responsive client landing page in an original illustrated railway world. No framework, runtime dependencies, API keys, or paid services are required. Playwright is a development-only dependency for real browser validation.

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

- A colorful railway theme with blue, coral, sunshine-yellow, pink and mint accents, an illustrated station landscape and a full-width sticky navbar.
- Every project is a numbered station along a continuous rail. A train follows actual scrolling, highlights the nearest station and announces its name. The route remeasures after filtering, resizing and content-size changes.
- Compact introductory directory, larger readable type and work-first project rows in a centered responsive layout.
- A small AI robot patrols left to right and back continuously along the viewport bottom. Clicking or activating it with the keyboard opens the contact section. It pauses on hover/focus so it is easy to click.
- A persistent header animation toggle pauses clouds, train steam and the robot. System reduced-motion preferences disable decorative animations and easing, keeping the contact robot stationary and clickable. Direct scroll-driven train positioning remains active without easing in both modes.
- Six filterable projects, including Papertrail's browser-local document chat with source passages and optional on-device AI. Web projects open their live sites; Android projects link directly to released APKs, not repository pages.
- Keyboard-accessible project detail dialogs and mobile navigation.
- Email enquiry builder and copy-email/brief actions. The form opens a mail draft; it does not send or store enquiries. Visitors need their own email app to send it.
- Responsive desktop and mobile layouts and project link fallback when JavaScript is disabled.
- Original SVG forest artwork and CSS product illustrations. These are illustrative previews, not screenshots of the apps.

## Deployment

The [GitHub Actions workflow](.github/workflows/deploy.yml) runs unit tests, builds `dist`, checks the responsive website in Chromium, and deploys GitHub Pages on every push to `main`. Browser tests cover actual scroll-driven train alignment at every station on mobile and desktop, filtered routes, paused/reduced decorations, the robot's repeating patrol and contact activation, project dialogs, font size thresholds, mobile navigation, contact drafts and centered layouts without overflow at 11 widths from 320px to 1440px.

Enable **Settings > Pages > Source > GitHub Actions**. GitHub Pages on a private repository requires an eligible paid plan; a public repository works on the free plan. The site uses relative asset links so it works at a repository subpath as well as a custom domain.

Only `dist` is published. The contact form has no backend. DM Sans and Manrope load from Google Fonts with local system/Georgia fallbacks if unavailable.

### Custom domain (Hostinger DNS, GitHub Pages hosting)

The GitHub Pages custom domain is `nehaaisolution.in`. Hosting and automatic deployments remain on GitHub Pages; Hostinger manages the domain's DNS.

In Hostinger's domain DNS records, replace the existing root (`@`) A record with these four records and update the existing `www` CNAME:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | oraclesoul.github.io |

Use the default TTL. Remove conflicting root A/AAAA/ALIAS records, but preserve MX, TXT and email-related records. Do not change nameservers or point `www` to a repository path. GitHub redirects `www` to the root domain when both are configured correctly.

After DNS propagation, check **Settings > Pages** for a successful DNS check and certificate provisioning, then enable **Enforce HTTPS**. DNS propagation and certificate availability can take up to 24 hours. Until DNS is updated, the custom domain will not serve this portfolio, and the original GitHub Pages URL may redirect there.

This site deploys through GitHub Actions: its custom domain is stored in GitHub Pages settings, not in a source `CNAME` file. See [GitHub's custom domain documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Updating the portfolio

Edit [projects.js](projects.js) to change names, descriptions and direct live/download URLs. For new projects, add an entry and matching illustration in [app.js](app.js) and [styles.css](styles.css), update filter counts, the directory copy and the no-JavaScript links in [index.html](index.html), and update the project counts and identities in [tests/site.test.js](tests/site.test.js) and [e2e/site.spec.js](e2e/site.spec.js).

The enquiry email is `neha@nehaaisolution.in`. Configure the mailbox with your email provider; static hosting does not create it. Preserve its DNS records when connecting the custom domain.
