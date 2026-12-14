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
    slices: prismic.SliceZone<ProjectsSlice | ContactSlice | ServicesSlice | AboutSlice | ClientsSlice | NotYetRenderedSlice>;
  },
  "homepage"
>;

// Every slice carries these two; show_on_page off keeps the content but drops the section and its menu link.
type SectionFields = { menu_label: prismic.KeyTextField; show_on_page: prismic.BooleanField };

// Slice types in the model that the site doesn't render yet; they're left out of the page and the menu.
type NotYetRenderedSlice = prismic.SharedSlice<
  "webinars",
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

type ServicesSlice = prismic.SharedSlice<
  "services",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & { services: prismic.GroupField<{ title: prismic.KeyTextField; description: prismic.KeyTextField }> }
  >
>;

type AboutSlice = prismic.SharedSlice<
  "about",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      description: prismic.KeyTextField;
      credentials: prismic.GroupField<{ label: prismic.KeyTextField; value: prismic.KeyTextField }>;
      team_member: prismic.GroupField<{ image: prismic.ImageField; name: prismic.KeyTextField; role: prismic.KeyTextField }>;
    }
  >
>;

// Each testimonial also has an `image`, not shown for now.
type ClientsSlice = prismic.SharedSlice<
  "clients",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & { testimonials: prismic.GroupField<{ quote: prismic.KeyTextField; attribution: prismic.KeyTextField }> }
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
  | { type: "projects"; projects: Project[] }
  | ({ type: "contact" } & Contact)
  | { type: "services"; services: Service[] }
  | ({ type: "about" } & About)
  | { type: "clients"; testimonials: Testimonial[] }
);

export type Testimonial = { quote: string; attribution: string };

export type Image = { src: string; srcset: string; alt: string; width: number; height: number };

export type About = {
  description: string;
  /** Only credentials with a value; staff leave a value empty to hide it. */
  credentials: { label: string; value: string }[];
  team: { name: string; role: string; image: Image | null }[];
};

export type Service = { title: string; description: string };

export type Project = {
  title: string;
  place: string;
  year: string;
  description: string;
  image: (Image & { landscape: boolean }) | null;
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
        case "services":
          return [{ ...base, type: slice.slice_type, services: slice.primary.services.map((i) => ({ title: i.title ?? "", description: i.description ?? "" })) }];
        case "about":
          return [{ ...base, type: slice.slice_type, ...toAbout(slice) }];
        case "clients":
          return [{ ...base, type: slice.slice_type, testimonials: slice.primary.testimonials.map((t) => ({ quote: t.quote ?? "", attribution: t.attribution ?? "" })) }];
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
    ? { ...image(p.image, [640, 1080, 1600, 2400]), landscape: p.image.dimensions.width > p.image.dimensions.height }
    : null,
});

const toAbout = ({ primary: p }: AboutSlice): About => ({
  description: p.description ?? "",
  credentials: p.credentials.filter((c) => c.value).map((c) => ({ label: c.label ?? "", value: c.value! })),
  team: p.team_member.map((m) => ({
    name: m.name ?? "",
    role: m.role ?? "",
    image: prismic.isFilled.image(m.image) ? image(m.image, [320, 640, 960]) : null,
  })),
});

const image = (field: prismic.FilledImageFieldImage, widths: number[]): Image => ({
  ...prismic.asImageWidthSrcSet(field, { widths })!,
  alt: field.alt ?? "",
  ...field.dimensions,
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
