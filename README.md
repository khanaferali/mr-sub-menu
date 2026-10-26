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

## Local administration

Run `npm run admin` in this project and open http://127.0.0.1:4323/admin/.
The editor runs separately from Astro, only on this computer. It is not linked from the website and is never copied into `dist`.

Choose a category, then add or edit items. Prices are entered in dollars. Apply changes updates a draft; Save menu writes it to the project. Both menu modes currently share this catalog. Categories containing items must be emptied before deletion. Use the arrows to reorder, or hide entries without deleting them. Photos can be selected from `public/images`.

Each save creates a timestamped copy of the previous catalog in `.admin-backups/`. Reload saved menu discards the current draft; saving a stale tab is rejected. Backups can be restored by copying the desired backup to `src/data/catalog.json` while the admin is stopped. Refresh the Astro development site after a save; run `npm run build` to refresh `dist` before publishing.

This is a local convenience tool, not an authenticated online administration service. Anyone with access to this computer can use it. Do not expose it through a tunnel or change the loopback binding. Online migration requires authentication restricted to Ali, server-side authorization, persistent storage, and a publication workflow. The UI's API adapter and `admin/store.mjs` separate editing from storage to support that migration.
