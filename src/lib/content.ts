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
    slices: prismic.SliceZone<ProjectsSlice | ContactSlice | ServicesSlice | AboutSlice | ClientsSlice | WebinarsSlice>;
  },
  "homepage"
>;

// Every slice carries these two; show_on_page off keeps the content but drops the section and its menu link.
type SectionFields = { menu_label: prismic.KeyTextField; show_on_page: prismic.BooleanField };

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

type WebinarsSlice = prismic.SharedSlice<
  "webinars",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      webinars: prismic.GroupField<{
        title: prismic.KeyTextField;
        description: prismic.KeyTextField;
        start_time: prismic.TimestampField;
        duration_in_minutes: prismic.NumberField;
        price_in_inr: prismic.NumberField;
        is_sold_out: prismic.BooleanField;
        registration_link: prismic.LinkField;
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
  /** The first Contact slice, shown on the page or not; /thank-you takes its details from here. */
  contact: Contact | null;
};

// A visible slice, in page order. `id` is its anchor; the menu links to every section with a menu label.
export type Section = { id: string; menuLabel: string } & (
  | { type: "projects"; projects: Project[] }
  | ({ type: "contact" } & Contact)
  | { type: "services"; services: Service[] }
  | ({ type: "about" } & About)
  | { type: "clients"; testimonials: Testimonial[] }
  | { type: "webinars"; webinars: Webinar[] }
);

export type Webinar = {
  title: string;
  description: string;
  /** ISO start time, UTC. */
  start: string;
  durationMinutes: number | null;
  priceINR: number | null;
  soldOut: boolean;
  /** The webinar.gg page. A row is bookable when it has one and isn't sold out. */
  bookingURL: string | null;
};

// Booking links are labelled "Book on webinar.gg", so any other destination, or plain http, is dropped.
const webinarGG = (url: string | null) => {
  const u = url && URL.canParse(url) ? new URL(url) : null;
  return u?.protocol === "https:" && (u.hostname === "webinar.gg" || u.hostname.endsWith(".webinar.gg")) ? url : null;
};

// Upcoming Webinars only, soonest first; ones without a start time are left out. The page drops those that start after the build.
const upcoming = (items: WebinarsSlice["primary"]["webinars"]): Webinar[] =>
  items
    .flatMap((w) => {
      const start = prismic.asDate(w.start_time);
      if (!start || start.getTime() <= Date.now()) return [];
      return [{
        title: w.title ?? "",
        description: w.description ?? "",
        start: start.toISOString(),
        durationMinutes: w.duration_in_minutes,
        priceINR: w.price_in_inr,
        soldOut: w.is_sold_out,
        bookingURL: webinarGG(prismic.asLink(w.registration_link)),
      }];
    })
    .sort((a, b) => a.start.localeCompare(b.start));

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

type MetaFields = { meta_title: prismic.KeyTextField; meta_description: prismic.KeyTextField; meta_image?: prismic.ImageField };

const toMeta = (d: MetaFields): Meta => ({
  title: d.meta_title ?? "",
  description: d.meta_description ?? "",
  image: d.meta_image && prismic.asImageSrc(d.meta_image, { width: 1200 }),
});

async function client() {
  const repository = import.meta.env.PRISMIC_REPOSITORY;
  if (!repository) throw new Error("Set PRISMIC_REPOSITORY to the Prismic repository's name.");
  // Test builds set PRISMIC_FIXTURES to a folder of recorded Prismic responses, read instead of the network.
  const fixtures = import.meta.env.PRISMIC_FIXTURES;
  const fetch = fixtures ? (await import("../../tests/fixtures/fetch")).fixtureFetch(fixtures) : undefined;
  return prismic.createClient(repository, { fetch, accessToken: import.meta.env.PRISMIC_ACCESS_TOKEN });
}

export async function getHome(): Promise<Home> {
  const doc = await (await client()).getSingle<HomeDocument>("homepage");
  const contact = doc.data.slices.flatMap((s) => (s.slice_type === "contact" ? [s] : []))[0];
  return {
    heroHeadlineHTML: headingsHTML(doc.data.hero_headline),
    heroSubheadline: doc.data.hero_subheadline ?? "",
    instagramURL: prismic.asLink(doc.data.instagram_url),
    meta: toMeta(doc.data),
    sections: sections(doc.data.slices),
    contact: contact ? toContact(contact) : null,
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
        case "webinars": {
          const webinars = upcoming(slice.primary.webinars);
          return webinars.length ? [{ ...base, type: slice.slice_type, webinars }] : [];
        }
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
    meta: toMeta(doc.data),
  };
}

type ThankYouDocument = prismic.PrismicDocument<
  {
    headline: prismic.RichTextField;
    subheadline: prismic.KeyTextField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
    meta_image: prismic.ImageField;
  },
  "thank_you_page"
>;

export type ThankYou = { headlineHTML: string; subheadline: string; meta: Meta };

export async function getThankYou(): Promise<ThankYou> {
  const doc = await (await client()).getSingle<ThankYouDocument>("thank_you_page");
  return {
    headlineHTML: headingsHTML(
      prismic.isFilled.richText(doc.data.headline)
        ? doc.data.headline
        : [{ type: "heading1", text: "Thanks for joining us.", spans: [] }],
    ),
    subheadline: doc.data.subheadline ?? "",
    meta: toMeta(doc.data),
  };
}
