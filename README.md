# one-dream-architecture

The Firm's website: an Astro static site whose content comes from Prismic.

- `npm run build`: needs `PRISMIC_REPOSITORY`, the Prismic repository name.
- `npm test`: builds the site from the recorded Prismic responses in `tests/fixtures` (no network) and runs the Playwright tests against it.
- `npm run check`: typecheck.

Prismic content models live in `customtypes/`.
