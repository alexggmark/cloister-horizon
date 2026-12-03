# Cloister Horizon

A Shopify theme for a small outerwear brand: a dark, line-ruled design built on the architecture of
Shopify's Horizon theme (sections, JSON templates, section groups, theme blocks and web
components), written from scratch.

> **Status:** early build. Pages render with placeholder sections while the real design is built
> phase by phase.

## Getting started

Requirements: [Node.js](https://nodejs.org/) 22 (see `.nvmrc`) and
[Shopify CLI](https://shopify.dev/docs/api/shopify-cli).

```sh
npm install
npm run dev
```

`npm run dev` reads the store, preview password and theme ID from `.env.public` and runs
`shopify theme dev` against that (unpublished) theme, with live reload at http://127.0.0.1:9292.

## Scripts

| Script                  | What it does                                                                 |
| ----------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`           | Local preview on the dev store                                               |
| `npm run check`         | Shopify Theme Check                                                          |
| `npm run format`        | Format every file with Prettier (incl. Liquid)                               |
| `npm run format:check`  | Check formatting without changing files                                      |
| `npm run lint`          | ESLint (JavaScript) and Stylelint (CSS)                                      |
| `npm run typecheck`     | Type-check the theme's JavaScript from its JSDoc annotations (no build step) |
| `npm test`              | All of the above except `dev`. CI runs the same checks on every push.        |
| `npm run setup:content` | Sets up metafields and a sample product on a development store (see below)   |

## Structure

```
layout/     theme.liquid, password.liquid
templates/  JSON templates (gift_card.liquid is the only Liquid template)
sections/   sections, plus header-group.json and footer-group.json
blocks/     theme blocks (public, and private blocks starting with "_")
snippets/   shared markup
assets/     base.css, JavaScript modules, icons
config/     theme settings
locales/    storefront strings and theme editor labels
```

Conventions in short:

- Every section renders through `snippets/section.liquid`, so the page's ruled lines stay intact
  however sections are reordered.
- A component's CSS lives in its own `{% stylesheet %}`; shared CSS lives in `assets/base.css`.
- JavaScript is plain ES modules (no build), mapped as `@theme/*`. Custom elements end in
  `-component`.
- Classes use BEM. State lives in ARIA or boolean attributes, never in `.is-*` classes.
- Every string is translated through `locales/`.

## Store setup

The product page uses one template. Product-specific content (highlights, size charts, features,
care guides, featured reviews) comes from metafields and metaobjects. A band whose content is
empty for a product simply doesn't show, so a product with nothing filled in still looks
complete. On a development store, `npm run setup:content` (below) creates every definition for
you. On any other store, create them by hand as listed here.

### Metaobjects

Create these under **Settings → Custom data → Metaobjects**. Turn on **Storefronts** access for
each one, or the theme can't read them. Then add entries under **Content → Metaobjects**.

| Type              | Used for                                                  | Fields (key: type)                                                                                                                                                              |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `product_feature` | One "details" card, reusable across products              | `title`: single line text\*; `text`: multi-line text\*; `image`: file                                                                                                           |
| `size_chart_row`  | One row of a size chart                                   | `size`: single line text\*; `values`: list of single line text\* (same order as the chart's columns)                                                                            |
| `size_chart`      | A size chart, shared by every product with that fit       | `name`: single line text\*; `unit`: single line text\* (choices `cm`, `in`); `columns`: list of single line text\*; `rows`: list of `size_chart_row`\*; `note`: multi-line text |
| `care_guide`      | Care steps, shared per fabric                             | `name`: single line text\*; `instructions`: rich text\*; `rewax_interval`: single line text                                                                                     |
| `customer_review` | A hand-picked review (product page, homepage testimonial) | `title`\*, `author`\*, `variant_label`: single line text; `body`: multi-line text\*; `rating`: rating 1–5\*; `verified`: true/false; `product`: product                         |
| `mega_menu_promo` | A promo card in a mega menu (see Menus)                   | `title`\*, `text`, `menu_item`\*: single line text; `image`: file; `link`: link\*; `position`: integer                                                                          |

\* required. Use the first field as the display name. Create `size_chart_row` before
`size_chart`, because the chart's `rows` field refers to it.

### Product metafields

Create these under **Settings → Custom data → Products**, in the `custom` namespace, with
**Storefronts** access on.

| Name             | Key                       | Type                                                 | Shows                                                      |
| ---------------- | ------------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| Highlights       | `custom.highlights`       | List of single line text (max 5, 80 characters each) | Tick list under the description                            |
| Size note        | `custom.size_note`        | Single line text (max 120)                           | Under the size buttons                                     |
| Fit note         | `custom.fit_note`         | Multi-line text                                      | Size & fit band                                            |
| Size chart       | `custom.size_chart`       | Metaobject → `size_chart`                            | Size & fit band, and the size guide                        |
| Details          | `custom.details`          | Rich text                                            | Accordion: Details                                         |
| Materials        | `custom.materials`        | Rich text                                            | Accordion: Materials & care                                |
| Care guide       | `custom.care_guide`       | Metaobject → `care_guide`                            | Accordion: Materials & care                                |
| Features         | `custom.features`         | List of metaobjects → `product_feature` (max 8)      | "The details" cards                                        |
| Featured reviews | `custom.featured_reviews` | List of metaobjects → `customer_review` (max 6)      | Reviews band                                               |
| Pairs with       | `custom.pairs_with`       | List of products (max 8)                             | "You might also like" (replaces automatic recommendations) |

Two more come from Shopify's **standard** definitions (Settings → Custom data → Products → Add
definition → pick from the standard list):

- **Product rating** (`reviews.rating`) and **Product rating count** (`reviews.rating_count`):
  stars under the title, the reviews summary, and optionally on product cards. Reviews apps fill
  these in automatically.
- **Colour** (`shopify.color-pattern`) is a category metafield, not one you create. Give the
  product a category, then connect its Colour option to the "Color" metafield (Products → the
  product → Colour option → "Connect to metafield"). Each value is an entry of Shopify's standard
  Color metaobject, whose colour or image becomes the swatch on the product page, the product
  cards and the colour filter.

**Collections:** `custom.subheading` (single line text) is defined by the setup script, but the
collection template shows the collection's **description** under its title. To use the subheading
instead, open the collection template in the theme editor, select the hero's text block and connect
it to the metafield.

### Product tags

| Tag             | Badge         |
| --------------- | ------------- |
| `best-seller`   | Bestseller    |
| `new`           | New           |
| `limited`       | Limited       |
| `back-in-stock` | Back in stock |

"Sale" and "Sold out" badges are automatic. A card shows at most two badges: sold out first, then
sale, then tags in the order above.

### Pages used by the product page

The product accordion's "Delivery & returns" and "Repairs" rows show the pages with the handles
`delivery-returns` and `repairs`. Pick other pages for them in the theme editor.

### Filters

Collection and search filters are Shopify's own, set up in the **Search & Discovery** app. The
theme shows each one in its own way:

- option filters such as Size show as pills;
- colour filters with swatches show as swatches;
- price shows as a from/to range;
- availability shows as an "In stock only" switch;
- everything else shows as checkboxes with counts.

### Sample content (development stores only)

`npm run setup:content` (`tools/setup-content.js`) fills the store in `.env.public` with the
design's catalogue, so pages can be built and tested against realistic content:

- every metafield and metaobject definition the theme reads;
- Shopify's standard Color metaobject, with the theme's four colours (swatches);
- the placeholder gradient images from `design/images/gradient-backgrounds/web/`, uploaded once
  to Files;
- the 14 products from the designs:
  - 11 outerwear pieces plus Merino Crew, Heavyweight Tee and Canvas Tote;
  - each has 3–4 images, Colour (with swatches) × Size, and the design's prices, sale prices and
    `new` / `best-seller` tags;
- the **Field Jacket** has every metafield filled (size chart, features, reviews, care guide)
  and XXL sold out;
- smart collections that fill themselves by type, tag or sale price: Outerwear, New in,
  Knitwear, Shirts & tees, Trousers, Accessories, Sale and Bestsellers;
- About, Repairs, Delivery & returns and Stockists pages;
- the design's menus (`main-menu`, `collection-links` and the four footer menus below) and its two
  mega menu promos;
- three journal posts in the News blog, for the homepage.
  Re-running replaces those menus' items.

It's safe to run again: it updates what's already there rather than duplicating it. It isn't part
of the theme, and `shopify theme` commands never upload it. Log in once first (opens a browser),
using the scopes listed at the top of the script:

```sh
npx shopify store auth --store <store>.myshopify.com --scopes <scopes>
```

Don't run it against a live store: it creates published products, collections and pages, and replaces
the main menu.

### Menus

Create these under **Content → Menus** (the handles matter; the theme editor can point at others).

**`main-menu`** (header). Up to three levels:

```
Shop                  level 1: a top-bar item; with sub-links it opens a mega menu
├─ Jackets            level 2: a category in the menu's left column (up to 8)
│  ├─ Rain jackets    level 3: links shown when the category is hovered (up to 12,
│  ├─ Insulated                 in two columns), followed by "View all Jackets"
│  └─ Shells
└─ Knitwear
   └─ …
Journal               a level-1 item without sub-links is a plain link
About
```

- Every level-2 item needs its own URL (usually its collection): "View all" links to it.
- On phones the same menu becomes the slide-in drawer. Level-2 items with links open a sub-panel.

**Promos** (`mega_menu_promo` metaobjects): an entry whose `menu_item` matches a level-1 title
(case doesn't matter) shows as an image card when that mega menu opens, up to two per menu, in
`position` order. All
entries also appear in a "Featured" row in the phone drawer.

**Footer:** `footer-shop`, `footer-help` and `footer-company` are the three columns (one level
each); `footer-legal` holds the small links in the bottom row.
