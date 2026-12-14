// The content source: the only code that talks to Prismic. Pages get plain content back.
import * as prismic from "@prismicio/client";
import { headingsHTML } from "./rich-text";

type ContactSlice = prismic.SharedSlice<
  "contact",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      headline: prismic.RichTextField;
      subheadline: prismic.KeyTextField;
      email: prismic.KeyTextField;
      phone: prismic.KeyTextField;
      address: prismic.KeyTextField;
      whatsapp_number: prismic.KeyTextField;
    }
  >
>;

type HomeDocument = prismic.PrismicDocument<
  {
    hero_headline: prismic.RichTextField;
    hero_subheadline: prismic.KeyTextField;
    instagram_url: prismic.LinkField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
    slices: prismic.SliceZone<ProjectsSlice | ContactSlice | NotYetRenderedSlice>;
  },
  "homepage"
>;

// Every slice carries these two; show_on_page off keeps the content but drops the section and its menu link.
type SectionFields = { menu_label: prismic.KeyTextField; show_on_page: prismic.BooleanField };

// Slice types in the model that the site doesn't render yet; they're left out of the page and the menu.
type NotYetRenderedSlice = prismic.SharedSlice<
  "about" | "clients" | "services" | "webinars",
  prismic.SharedSliceVariation<"default", SectionFields>
>;

type ProjectsSlice = prismic.SharedSlice<
  "projects",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      projects: prismic.GroupField<{
        image: prismic.ImageField;
        title: prismic.KeyTextField;
        description: prismic.KeyTextField;
        place: prismic.KeyTextField;
        year: prismic.KeyTextField;
      }>;
    }
  >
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
  sections: Section[];
};

// A visible slice, in page order. `id` is its anchor; the menu links to every section with a menu label.
export type Section = { id: string; menuLabel: string } & (
  { type: "projects"; projects: Project[] } | ({ type: "contact" } & Contact)
);

export type Project = {
  title: string;
  place: string;
  year: string;
  description: string;
  image: { src: string; srcset: string; alt: string; width: number; height: number; landscape: boolean } | null;
};

export type Contact = {
  headlineHTML: string;
  subheadline: string;
  email: string;
  phone: string;
  address: string;
  /** A wa.me link, or null when no WhatsApp number is set. */
  whatsappURL: string | null;
};

const toContact = ({ primary: p }: ContactSlice): Contact => ({
  headlineHTML: headingsHTML(p.headline),
  subheadline: p.subheadline ?? "",
  email: p.email ?? "",
  phone: p.phone ?? "",
  address: p.address ?? "",
  whatsappURL: p.whatsapp_number ? `https://wa.me/${p.whatsapp_number.replace(/\D/g, "")}` : null,
});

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
    sections: sections(doc.data.slices),
  };
}

function sections(slices: HomeDocument["data"]["slices"]): Section[] {
  const seen = new Map<string, number>();
  return slices
    .filter((slice) => slice.primary.show_on_page)
    .flatMap((slice): Section[] => {
      // The slice type is the anchor (#projects, #contact); a repeated type gets #projects-2 and so on.
      const n = (seen.get(slice.slice_type) ?? 0) + 1;
      seen.set(slice.slice_type, n);
      const base = { id: n > 1 ? `${slice.slice_type}-${n}` : slice.slice_type, menuLabel: slice.primary.menu_label ?? "" };
      switch (slice.slice_type) {
        case "projects":
          return [{ ...base, type: slice.slice_type, projects: slice.primary.projects.map(project) }];
        case "contact":
          return [{ ...base, type: slice.slice_type, ...toContact(slice) }];
        default:
          return [];
      }
    });
}

const project = (p: ProjectsSlice["primary"]["projects"][number]): Project => ({
  title: p.title ?? "",
  place: p.place ?? "",
  year: p.year ?? "",
  description: p.description ?? "",
  image: prismic.isFilled.image(p.image)
    ? {
        ...prismic.asImageWidthSrcSet(p.image, { widths: [640, 1080, 1600, 2400] })!,
        alt: p.image.alt ?? "",
        ...p.image.dimensions,
        landscape: p.image.dimensions.width > p.image.dimensions.height,
      }
    : null,
});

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
