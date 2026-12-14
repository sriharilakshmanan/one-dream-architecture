// The content source: the only code that talks to Prismic. Pages get plain content back.
import * as prismic from "@prismicio/client";
import { headingsHTML } from "./rich-text";

type HomeDocument = prismic.PrismicDocument<
  {
    hero_headline: prismic.RichTextField;
    hero_side_line: prismic.KeyTextField;
    instagram: prismic.LinkField;
  },
  "home"
>;

export type Home = {
  heroHeadlineHTML: string;
  heroSideLine: string;
  instagramURL: string | null;
};

async function client() {
  const repository = import.meta.env.PRISMIC_REPOSITORY;
  if (!repository) throw new Error("Set PRISMIC_REPOSITORY to the Prismic repository name.");
  // Test builds set PRISMIC_FIXTURES to a folder of recorded Prismic responses, read instead of the network.
  const fixtures = import.meta.env.PRISMIC_FIXTURES;
  const fetch = fixtures ? (await import("../../tests/fixtures/fetch")).fixtureFetch(fixtures) : undefined;
  return prismic.createClient(repository, { fetch });
}

export async function getHome(): Promise<Home> {
  const doc = await (await client()).getSingle<HomeDocument>("home");
  return {
    heroHeadlineHTML: headingsHTML(doc.data.hero_headline),
    heroSideLine: doc.data.hero_side_line ?? "",
    instagramURL: prismic.asLink(doc.data.instagram),
  };
}
