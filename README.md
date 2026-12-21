# Hart Dental website

[Open the Hart Dental preview](https://jlsp124.github.io/hart-dental-website/)

A family dental practice in Prince George, BC. The site uses Astro and keeps the clinic’s existing service URLs.

![Dentistry with Hart](public/og-hart-dental.jpg)

The GitHub Pages version is only a preview. It is set to `noindex`, does not replace the live Hart Dental website, and does not send appointment requests.

## Included

- 23 content routes, including the existing service URLs
- responsive desktop and mobile layouts
- Hart Dental’s team photo on the homepage and social card, plus [illustrative lifestyle imagery](docs/IMAGERY.md)
- keyboard navigation, a service guide and a motion switch in the footer
- page metadata, sitemaps, breadcrumbs, and structured data
- appointment-request form code for a future Cloudflare Pages deployment
- automated route, SEO, responsive, accessibility, and form tests

## Run locally

Use Node.js 24 and npm.

```powershell
npm ci
npm run dev
```

Install the Playwright Chromium shell once, then run the full checks. The tests start a dedicated Wrangler server on port 4368.

```powershell
npx playwright install chromium --only-shell
npm run qa
```

Preview the built site with:

```powershell
npm run preview
```

## Preview vs production

The public GitHub Pages build is intentionally separate from the real Hart Dental site. It does not change the production domain, DNS, email, analytics, Search Console, or business listings.

GitHub Pages also cannot run the appointment-request function, so the preview validates the form but does not send anything. The production version is designed for Cloudflare Pages, where the form can use Turnstile and email delivery once the required configuration is added.

Before any real launch, see:

- [Production migration checklist](docs/PRODUCTION_MIGRATION_CHECKLIST.md)
- [URL migration map](docs/URL_MIGRATION_MAP.md)
- [Contact form setup](docs/CONTACT_FORM_SETUP.md)
- [SEO regression checklist](docs/SEO_REGRESSION_CHECKLIST.md)

## Design and search

The [visual system](docs/VISUAL_SYSTEM.md) explains the tile animation, responsive menus and motion preference. The [search checks](scripts/seo-check.mjs) validate the page titles, links, canonicals, office details, dentist profiles, treatment list and visible FAQ answers. Search previews remain separate from the production domain.

## Notes

The project keeps the current site's established URLs where possible so a future migration does not unnecessarily throw away existing search value. Research, design notes, and asset/source records are kept under `docs/` for reference.

The old site mirror is excluded from Git and is not shipped with this project.
