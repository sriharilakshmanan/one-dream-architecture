// Answers Prismic API calls from the JSON files in `dir`, so test builds need no network.
// The repository call gets api.json; a document query for type X gets X.json.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const fixtureFetch = (dir: string) => async (input: RequestInfo | URL): Promise<Response> => {
  const url = new URL(input instanceof Request ? input.url : input);
  let file = "api.json";
  if (url.pathname.endsWith("/documents/search")) {
    const type = url.searchParams.getAll("q").join(" ").match(/document\.type,\s*"([^"]+)"/)?.[1];
    if (!type) throw new Error(`No fixture for Prismic query ${url}`);
    file = `${type}.json`;
  }
  const body = await readFile(resolve(dir, file), "utf8");
  return new Response(body, { headers: { "content-type": "application/json" } });
};
