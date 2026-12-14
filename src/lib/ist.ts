// Webinar times read in India Standard Time, whatever the visitor's timezone. Used at build and again in the browser.
const ist = (at: string | number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options }).format(new Date(at));

/** "Thu, 31 Dec"; the year is added only when it differs from the IST year at `now`. */
export const istDay = (at: string, now = Date.now()) =>
  ist(at, { weekday: "short", day: "numeric", month: "short", ...(ist(at, { year: "numeric" }) !== ist(now, { year: "numeric" }) && { year: "numeric" }) });

/** "₹1,25,000": rupees grouped the Indian way. */
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** "6:30 pm IST" */
export const istTime = (at: string) => `${ist(at, { hour: "numeric", minute: "2-digit" })} IST`;
