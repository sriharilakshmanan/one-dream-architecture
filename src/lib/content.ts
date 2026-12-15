// The content source: the only code that talks to Prismic. Pages get plain content back.
import * as prismic from "@prismicio/client";
import { PRISMIC_ACCESS_TOKEN, PRISMIC_FIXTURES, PRISMIC_REPOSITORY } from "astro:env/server";
import { headingsHTML } from "./rich-text";

// A build fetches each document once, however many components ask, so every page sees one version of the content.
// The dev server fetches afresh each time, so edits published in Prismic show on reload.
const once = <T>(load: () => Promise<T>) => {
  let cached: Promise<T> | undefined;
  return () => (import.meta.env.DEV ? load() : (cached ??= load()));
};

type ContactSlice = prismic.SharedSlice<
  "contact",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      tagline: prismic.KeyTextField;
      email: prismic.KeyTextField;
      phone: prismic.KeyTextField;
      whatsapp_number: prismic.KeyTextField;
      instagram_url: prismic.LinkField;
      street_address: prismic.KeyTextField;
      city: prismic.KeyTextField;
      state: prismic.KeyTextField;
      postal_code: prismic.KeyTextField;
      country: prismic.KeyTextField;
    }
  >
>;

type HomeDocument = prismic.PrismicDocument<
  {
    hero_headline: prismic.RichTextField;
    hero_tagline: prismic.KeyTextField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
    area_served: prismic.KeyTextField;
    opening_hours: prismic.GroupField<{ day: prismic.SelectField<Day>; opens: prismic.KeyTextField; closes: prismic.KeyTextField }>;
    other_social_profiles: prismic.GroupField<{ url: prismic.LinkField }>;
    slices: prismic.SliceZone<ProjectsSlice | ContactSlice | ServicesSlice | AboutSlice | ClientsSlice | WebinarsSlice>;
  },
  "homepage"
>;

// Every slice carries these; show_on_page off keeps the content but drops the section and its menu link.
type SectionFields = { menu_label: prismic.KeyTextField; show_on_page: prismic.BooleanField; title: prismic.RichTextField };

type ProjectsSlice = prismic.SharedSlice<
  "projects",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & {
      // Up to eight photos, image_01 to image_08; empty ones are skipped.
      projects: prismic.GroupField<Record<`image_0${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`, prismic.ImageField> & {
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
      image: prismic.ImageField;
      description: prismic.KeyTextField;
      credentials: prismic.GroupField<{ label: prismic.KeyTextField; value: prismic.KeyTextField }>;
    }
  >
>;

type ClientsSlice = prismic.SharedSlice<
  "clients",
  prismic.SharedSliceVariation<
    "default",
    SectionFields & { testimonials: prismic.GroupField<{ image: prismic.ImageField; quote: prismic.KeyTextField; attribution: prismic.KeyTextField }> }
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
  heroTagline: string;
  meta: Meta;
  /** For search engines: where the Firm takes projects, its hours, and its profiles beyond Instagram. */
  areaServed: string;
  openingHours: OpeningHours[];
  otherProfileURLs: string[];
  sections: Section[];
  /** The first Contact slice, shown on the page or not; /thank-you takes its details from here. */
  contact: Contact | null;
};

// A visible slice, in page order. `id` is its anchor; the menu links to every section with a menu label.
// `titleHTML` is the section's H2; empty, the section is titled with its menu label.
export type Section = { id: string; menuLabel: string; titleHTML: string } & (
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
  /** The booking page. A row is bookable when it has one and isn't sold out. */
  bookingURL: string | null;
};

// Booking links go to whichever site hosts the Webinars; plain http is dropped.
const bookingLink = (url: string | null) => {
  const u = url && URL.canParse(url) ? new URL(url) : null;
  return u?.protocol === "https:" ? url : null;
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
        bookingURL: bookingLink(prismic.asLink(w.registration_link)),
      }];
    })
    .sort((a, b) => a.start.localeCompare(b.start));

export type Testimonial = { quote: string; attribution: string; image: Image | null };

export type Image = { src: string; srcset: string; alt: string; width: number; height: number };

export type About = {
  image: Image | null;
  description: string;
  /** Only credentials with a value; staff leave a value empty to hide it. */
  credentials: { label: string; value: string }[];
};

export type Service = { title: string; description: string };

export type Project = {
  title: string;
  place: string;
  year: string;
  description: string;
  /** In order; the first sets the frame's shape and whether the Project runs full width. */
  images: Image[];
  landscape: boolean;
};

type Day = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";

/** One open day; `opens` and `closes` are 24-hour HH:MM. */
export type OpeningHours = { day: Day; opens: string; closes: string };

// Hours are typed by hand: a row without a day or with a time not in HH:MM is left out rather than misread.
const hhmm = (t: string | null): t is string => !!t && /^([01]\d|2[0-3]):[0-5]\d$/.test(t.trim());
const openingHours = (rows: HomeDocument["data"]["opening_hours"]): OpeningHours[] =>
  rows.flatMap((r) => (r.day && hhmm(r.opens) && hhmm(r.closes) ? [{ day: r.day, opens: r.opens.trim(), closes: r.closes.trim() }] : []));

/** Each part as entered; any may be empty. */
export type Address = { street: string; city: string; state: string; postalCode: string; country: string };

export type Contact = {
  titleHTML: string;
  tagline: string;
  email: string;
  phone: string;
  address: Address;
  instagramURL: string | null;
  /** A wa.me link, or null when no WhatsApp number is set. */
  whatsappURL: string | null;
};

const toContact = ({ primary: p }: ContactSlice): Contact => ({
  titleHTML: headingsHTML(p.title),
  tagline: p.tagline ?? "",
  email: p.email ?? "",
  phone: p.phone ?? "",
  instagramURL: prismic.asLink(p.instagram_url),
  address: { street: p.street_address ?? "", city: p.city ?? "", state: p.state ?? "", postalCode: p.postal_code ?? "", country: p.country ?? "" },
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

const client = once(async () => {
  const fetch = PRISMIC_FIXTURES ? (await import("../../tests/fixtures/fetch")).fixtureFetch(PRISMIC_FIXTURES) : undefined;
  return prismic.createClient(PRISMIC_REPOSITORY, { fetch, accessToken: PRISMIC_ACCESS_TOKEN });
});

export const getHome = once(async (): Promise<Home> => {
  const doc = await (await client()).getSingle<HomeDocument>("homepage");
  const contact = doc.data.slices.flatMap((s) => (s.slice_type === "contact" ? [s] : []))[0];
  return {
    heroHeadlineHTML: headingsHTML(doc.data.hero_headline),
    heroTagline: doc.data.hero_tagline ?? "",
    meta: toMeta(doc.data),
    areaServed: doc.data.area_served ?? "",
    openingHours: openingHours(doc.data.opening_hours),
    otherProfileURLs: doc.data.other_social_profiles.flatMap((p) => prismic.asLink(p.url) ?? []),
    sections: sections(doc.data.slices),
    contact: contact ? toContact(contact) : null,
  };
});

function sections(slices: HomeDocument["data"]["slices"]): Section[] {
  const seen = new Map<string, number>();
  return slices
    .filter((slice) => slice.primary.show_on_page)
    .flatMap((slice): Section[] => {
      // The slice type is the anchor (#projects, #contact); a repeated type gets #projects-2 and so on.
      const n = (seen.get(slice.slice_type) ?? 0) + 1;
      seen.set(slice.slice_type, n);
      const base = {
        id: n > 1 ? `${slice.slice_type}-${n}` : slice.slice_type,
        menuLabel: slice.primary.menu_label ?? "",
        titleHTML: headingsHTML(slice.primary.title),
      };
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
          return [{ ...base, type: slice.slice_type, testimonials: slice.primary.testimonials.map((t) => ({
            quote: t.quote ?? "",
            attribution: t.attribution ?? "",
            image: prismic.isFilled.image(t.image) ? image(t.image, [320, 640, 960]) : null,
          })) }];
        case "webinars": {
          const webinars = upcoming(slice.primary.webinars);
          return webinars.length ? [{ ...base, type: slice.slice_type, webinars }] : [];
        }
        default:
          return [];
      }
    });
}

const project = (p: ProjectsSlice["primary"]["projects"][number]): Project => {
  const filled = [p.image_01, p.image_02, p.image_03, p.image_04, p.image_05, p.image_06, p.image_07, p.image_08].filter(prismic.isFilled.image);
  return {
    title: p.title ?? "",
    place: p.place ?? "",
    year: p.year ?? "",
    description: p.description ?? "",
    images: filled.map((i) => image(i, [640, 1080, 1600, 2400])),
    landscape: !!filled[0] && filled[0].dimensions.width > filled[0].dimensions.height,
  };
};

const toAbout = ({ primary: p }: AboutSlice): About => ({
  description: p.description ?? "",
  image: prismic.isFilled.image(p.image) ? image(p.image, [640, 1080, 1600, 2400]) : null,
  credentials: p.credentials.filter((c) => c.value).map((c) => ({ label: c.label ?? "", value: c.value! })),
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
    tagline: prismic.KeyTextField;
    meta_title: prismic.KeyTextField;
    meta_description: prismic.KeyTextField;
    meta_image: prismic.ImageField;
  },
  "thank_you_page"
>;

export type ThankYou = { headlineHTML: string; tagline: string; meta: Meta };

export const getThankYou = once(async (): Promise<ThankYou> => {
  const doc = await (await client()).getSingle<ThankYouDocument>("thank_you_page");
  return {
    headlineHTML: headingsHTML(
      prismic.isFilled.richText(doc.data.headline)
        ? doc.data.headline
        : [{ type: "heading1", text: "Thanks for joining us.", spans: [] }],
    ),
    tagline: doc.data.tagline ?? "",
    meta: toMeta(doc.data),
  };
});
