import * as prismic from "@prismicio/client";

// The closing full stop of an H1 or H2 takes the Mark's terracotta (.dot).
const dot = (html: string) =>
  html.trimEnd().endsWith(".") ? `${html.trimEnd().slice(0, -1)}<span class="dot">.</span>` : html;

export const headingsHTML = (field: prismic.RichTextField) =>
  prismic.asHTML(field, {
    serializer: {
      heading1: ({ children }) => `<h1>${dot(children)}</h1>`,
      heading2: ({ children }) => `<h2>${dot(children)}</h2>`,
    },
  }) ?? "";
