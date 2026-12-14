import * as prismic from "@prismicio/client";

// The closing full stop of an H1 or H2 takes the Mark's terracotta (.dot), even inside trailing inline tags (</em>).
const terracottaFullStop = (html: string) =>
  html.replace(/\.((?:<\/[a-z]+>)*)\s*$/, '<span class="dot">.</span>$1');

export const headingsHTML = (field: prismic.RichTextField) =>
  prismic.asHTML(field, {
    serializer: {
      heading1: ({ children }) => `<h1>${terracottaFullStop(children)}</h1>`,
      heading2: ({ children }) => `<h2>${terracottaFullStop(children)}</h2>`,
    },
  }) ?? "";
