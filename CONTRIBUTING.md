# Contributing

1. Work on a branch from `development`.
2. Run `npm install` once, then `npm run dev` to preview on the dev store.
3. Before pushing, run `npm test`. It must pass: formatting, linting, type checking and Theme Check.
4. `.theme-check.yml` extends `theme-check:recommended` with no overrides. Fix the code, not the
   config.
5. Never push to or publish the live theme.

Code from other themes (including Shopify's Horizon and Dawn) must not be copied into this
repository. Learn the pattern, then write it fresh.
