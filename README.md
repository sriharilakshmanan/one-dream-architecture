# one-dream-architecture

The Firm's website: an Astro static site whose content comes from Prismic.

- `npm run build`: needs `PRISMIC_REPOSITORY`, the Prismic repository name.
- `npm test`: builds the site from the recorded Prismic responses in `tests/fixtures` (no network) and runs the Playwright tests against it.
- `npm run check`: typecheck.

Prismic content models live in `customtypes/` (types) and `slices/` (shared slices). They are built in the Prismic Type Builder and pulled here with `npx prismic mcp call get_custom_type` / `get_shared_slice`; the CLI's `pull` does not support Astro.
