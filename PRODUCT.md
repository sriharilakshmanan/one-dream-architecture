# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Decided in the wayfinder map (issue #1, "Decide: stack and CMS"): an Astro static site on Cloudflare Workers (static assets only; Cloudflare now recommends Workers over Pages for new sites), rebuilt by a Prismic publish webhook. Prismic Free with one shared seat. Images through imgix. No server code. Web3Forms for the contact form, Cloudflare Web Analytics (cookieless). The spec is issue #26; the site frame (#36) is built: content from Prismic through one content source module, tested with Playwright against a build from recorded Prismic responses.

## Users

- **Prospective clients** of the Firm: homeowners planning a house or renovation, developers and commercial clients commissioning larger projects, and interiors clients. They come to judge the Firm's work and get in touch.
- **Webinar audience:** homeowners and the general public who want to learn how to plan and build their home. They come to find an upcoming Webinar and book it on webinar.gg.
- **Firm staff:** non-technical staff who edit content (sections, Projects, Webinars) in Prismic.

## Product Purpose

The public website of One Dream Architecture (the Firm), a sole proprietorship in Chennai, India, that takes projects from architecture through planning, construction and interiors. It shows the Firm's work and services, and lists upcoming paid Webinars that link out to webinar.gg for booking. Success: prospective clients make contact through the form, and the public books Webinars.

## Positioning

One firm from A to Z. The Firm handles a whole building project, covering architecture, planning, construction and interiors, so a client deals with one team from first sketch to finished interior. (Confirmed by the PO, 2026-12-08.)

## Operating Context

- One home page: header, hero, then sections staff can reorder or hide in the CMS (About, Services, Projects, Testimonials, Webinars, Contact). The menu lists the visible sections and scrolls to them.
- Plus an After-Webinar page at `/thank-you?webinar=<short-name>` (webinar.gg redirects there after a session; it holds the contact form) and a privacy page at `/privacy-policy`.
- Registrants come from India and abroad. Prices are in INR. Webinar times are entered and shown in IST.

## Capabilities and Constraints

- **webinar.gg owns** the Webinar pages, booking, payment (as merchant), receipts, invites and email reminders. The site builds no checkout, receipts or messaging.
- **Webinars list:** staff enter each Webinar in Prismic (title, one-line description, IST date and time, duration, INR price, webinar.gg link, sold-out switch). Past Webinars are hidden by a client-side date check. The section and its menu link hide when none are upcoming.
- Every Webinar is paid, one fixed price, with a seat limit. No coupons, early-bird pricing or free Webinars.
- **No Project detail pages:** each Project is a large photo with a 1–2 sentence description, place and year, and no link.
- Our own styled contact form, sent through Web3Forms. No consent checkbox; a privacy line sits under Send.
- No refund page: webinar.gg's default terms apply.
- Domain: `onedreamarchitecture.com` (not yet bought), at Cloudflare.
- Terminology from `GLOSSARY.md`: Firm, Webinar, Registrant, Attendee, Mark, Lockup.

## Brand Commitments

- The stacked O-D-A Mark (an "A" of stacked pieces holding an O and a D), gapped and rounded, plus a small-size Mark. Outfit wordmark.
- Palette F, Slate & Terracotta, shared by logo and site.
- Look F from the design-direction prototype: a large-type ruled hero on a light ground, then large offset project photos.
- The logo set and tokens (`tokens/tokens.css`, `tokens.json`) live under `docs/design/logo/`, and the site uses them directly; `tokens.css` differs from the prototype branch only in loading Outfit self-hosted instead of from Google Fonts. Look F is `docs/design/prototype-direction.html` on the same branch.

## Evidence on Hand

- Logo set and design tokens (see above).
- **Not yet gathered:** About copy, Services, Projects and photos, Testimonials, founder or team photo, contact details. They're tracked in "Task: gather site content" (issue #9). Never fabricate testimonials, projects, clients or credentials; use clearly marked placeholders until the real material arrives.

## Product Principles

1. One firm, start to finish: Services and Projects show the full span, from architecture and planning through construction to interiors, not just design.
2. The work leads: project photography carries the portfolio, with words kept short.
3. Staff can run it alone: every piece of content can be edited, reordered or hidden in Prismic without a developer.
4. Build only what webinar.gg doesn't already do.
