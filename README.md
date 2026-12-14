# one-dream-architecture

The Firm's website: an Astro static site whose content comes from Prismic.

- `npm run build`: reads variables from the shell or a `.env` file (`cp .env.example .env`). Needs `PRISMIC_REPOSITORY`, the Prismic repository name, and `WEB3FORMS_ACCESS_KEY`.
  Set `PRISMIC_ACCESS_TOKEN` when the repository's API is private.
  Set `CF_WEB_ANALYTICS_TOKEN` to include Cloudflare Web Analytics; without it no analytics script is built in.
- `npm test`: builds the site from the recorded Prismic responses in `tests/fixtures` (no network) and runs the Playwright tests against it.
- `npm run check`: typecheck.
- `npm run deploy`: uploads `dist/` as an assets-only Cloudflare Worker (`cloudflare.config.ts`).
  Workers Builds runs `npm run build`, then this; the variables above go in its build variables, not the Worker's runtime ones.

Prismic content models live in `customtypes/` (types) and `slices/` (shared slices). They are built in the Prismic Type Builder and pulled here with `npx prismic mcp call get_custom_type` / `get_shared_slice`; the CLI's `pull` does not support Astro.
