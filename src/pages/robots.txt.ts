import type { APIRoute } from "astro";

// The workers.dev hosts are kept out of search by public/_headers, not here: robots.txt is the same file on every host.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap-index.xml", site).href}\n`);
