# Mr. Sub

Mobile-first static Astro menu with a branded animated welcome page, dine-in and delivery routes, 12 categories, 130 legacy menu items, search, and category navigation. No backend or admin dashboard is included.

## Local development

Use Node.js 22 LTS or newer compatible Node and npm:

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Routes: `/`, `/menu/dine-in/`, `/menu/delivery/`. `dist/` is the complete static output. Fonts are bundled locally, with no external font request. Decorative food art is original SVG, not food photography. All public menu content is rendered into HTML and remains available without JavaScript.

## Edit menu content

Edit `src/data/catalog.json`. Prices are integer **US cents** (700 means $7.00). Preserve item/category IDs. `nameAr` and ingredient descriptions are only populated where present in the historical source; do not infer allergen information. Categories and items have numeric `order` fields.

For differences between menus, edit `menuOverrides` in `src/data/menu.ts`, using stable IDs. Override `price`, `description`, `hidden`, `order`, `image`, or other item fields. Category overrides support `name`, `order`, and `hidden`. Hidden categories exclude their items, and empty categories are omitted. The shared loader is the future CMS/API boundary; static rebuilds can be triggered by CMS webhooks later.

Example delivery override (replace with a real catalog ID):

```ts
delivery: { items: { 'item-105730': { price: 750 } } }
```

## Add photos

Place optimized WebP/AVIF files in `public/images/` and set an item's `image` to `/images/filename.webp`. Keep it `null` to show a complete text-only row. Photos are lazy-loaded with fixed dimensions. No placeholder photos are used. `public/logo.webp` is a crop of the supplied PDF's logo, with original lettering and colors retained. The dominant amber pixel was measured as RGB (243, 158, 29), `#F39E1D`.

## Deploy to Cloudflare Pages

Connect the repository, set the project root to `mr-sub` if publishing the parent workspace, build command to `npm run build`, and output directory to `dist`. If this directory is the repository root, leave the project root blank. No adapter, database, runtime secrets, or paid server is required. Configure the domain through Pages after content approval. No `site` URL is hard-coded; add Astro `site` and canonical metadata when the final domain is confirmed.

The `.openai/hosting.json` is for the private Sites review deployment and is not required for Cloudflare Pages. Deployment to a review URL does not connect or purchase the final domain.

## Content approval

Read `CONTENT-REVIEW.md` before public launch. The historical source is https://rest.thrubits.com/restaurant/mr-sub, imported on 2026-10-18. Prices, availability, names, and supplied ingredient descriptions require owner approval. The site intentionally excludes unconfirmed hours, contact details, ordering, and allergy claims.

## Accessibility and performance

Native links and scrolling, visible focus, a skip link, semantic sections, accessible search feedback, RTL ingredient text, and reduced-motion support. Animation is limited to the welcome illustration/entrance. Menu pages do not load GSAP. Responsive tests should cover 320, 375, 390, 768 and 1440 pixel widths; device testing should still be completed before final launch.
