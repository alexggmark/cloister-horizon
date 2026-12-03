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

| Script                 | What it does                                                                 |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Local preview on the dev store                                               |
| `npm run check`        | Shopify Theme Check                                                          |
| `npm run format`       | Format every file with Prettier (incl. Liquid)                               |
| `npm run format:check` | Check formatting without changing files                                      |
| `npm run lint`         | ESLint (JavaScript) and Stylelint (CSS)                                      |
| `npm run typecheck`    | Type-check the theme's JavaScript from its JSDoc annotations (no build step) |
| `npm test`             | All of the above except `dev`. CI runs the same checks on every push.        |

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
care guides, featured reviews) comes from metafields and metaobjects. A setup guide listing every
definition will be added here before launch.
