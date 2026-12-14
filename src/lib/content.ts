// The content source: the only code that talks to Prismic. Pages get plain content back.
import * as prismic from "@prismicio/client";
import { headingsHTML } from "./rich-text";

type HomeDocument = prismic.PrismicDocument<
  {
    hero_headline: prismic.RichTextField;
    hero_subheadline: prismic.KeyTextField;
    instagram_url: prismic.LinkField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
  },
  "homepage"
>;

type PolicyDocument = prismic.PrismicDocument<
  {
    title: prismic.RichTextField;
    body_text: prismic.RichTextField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
    meta_image: prismic.ImageField;
  },
  "policy"
>;

export type Policy = {
  titleHTML: string;
  bodyHTML: string;
  meta: Meta;
};

export type Home = {
  heroHeadlineHTML: string;
  heroSubheadline: string;
  instagramURL: string | null;
  meta: Meta;
};

// What a page tells search engines and link previews. Empty fields fall back to the site's defaults in the layout.
// `image` is a meta_image URL where the type has one; without it, previews use the Lockup.
export type Meta = { title: string; description: string; image?: string | null };

async function client() {
  const repository = import.meta.env.PRISMIC_REPOSITORY;
  if (!repository) throw new Error("Set PRISMIC_REPOSITORY to the Prismic repository's name.");
  // Test builds set PRISMIC_FIXTURES to a folder of recorded Prismic responses, read instead of the network.
  const fixtures = import.meta.env.PRISMIC_FIXTURES;
  const fetch = fixtures ? (await import("../../tests/fixtures/fetch")).fixtureFetch(fixtures) : undefined;
  return prismic.createClient(repository, { fetch });
}

export async function getHome(): Promise<Home> {
  const doc = await (await client()).getSingle<HomeDocument>("homepage");
  return {
    heroHeadlineHTML: headingsHTML(doc.data.hero_headline),
    heroSubheadline: doc.data.hero_subheadline ?? "",
    instagramURL: prismic.asLink(doc.data.instagram_url),
    meta: { title: doc.data.meta_title ?? "", description: doc.data.meta_description ?? "" },
  };
}

export async function getPolicy(uid: string): Promise<Policy> {
  const doc = await (await client()).getByUID<PolicyDocument>("policy", uid);
  return {
    titleHTML: headingsHTML(doc.data.title),
    bodyHTML: headingsHTML(doc.data.body_text),
    meta: {
      title: doc.data.meta_title ?? "",
      description: doc.data.meta_description ?? "",
      image: prismic.asImageSrc(doc.data.meta_image, { width: 1200 }),
    },
  };
}
