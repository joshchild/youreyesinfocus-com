import sanitizeHtml from "sanitize-html";
import { localHref } from "../routing";

const embedHosts = [
  "www.youtube.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "www.google.com",
  "maps.google.com",
  "forms.monday.com",
];

export function sourceMarkup(html: string, canonical: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      ...new Set([
        ...sanitizeHtml.defaults.allowedTags,
        "img",
        "picture",
        "source",
        "video",
        "audio",
        "iframe",
        "address",
        "details",
        "summary",
        "time",
        "mark",
        "section",
        "aside",
        "abbr",
      ]),
    ],
    allowedAttributes: {
      "*": ["id", "class", "title", "aria-label", "aria-hidden", "role"],
      a: ["href", "target", "rel", "download"],
      div: ["tabindex"],
      img: [
        "src",
        "srcset",
        "sizes",
        "width",
        "height",
        "alt",
        "loading",
        "decoding",
      ],
      iframe: [
        "src",
        "width",
        "height",
        "loading",
        "allowfullscreen",
        "referrerpolicy",
        "title",
      ],
      video: [
        "src",
        "width",
        "height",
        "controls",
        "poster",
        "preload",
        "playsinline",
      ],
      audio: ["src", "controls", "preload"],
      source: ["src", "srcset", "sizes", "type", "media", "width", "height"],
      time: ["datetime"],
      ol: ["start", "reversed", "type"],
      li: ["value"],
      td: ["colspan", "rowspan", "headers"],
      th: ["scope", "colspan", "rowspan", "headers"],
      details: ["open"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel", "sms"],
    allowedSchemesByTag: { iframe: ["https"] },
    allowProtocolRelative: false,
    allowedIframeHostnames: embedHosts,
    exclusiveFilter(frame) {
      return frame.tag === "iframe" && !frame.attribs.src;
    },
    transformTags: {
      a: (tagName, attributes) => ({
        tagName,
        attribs: {
          ...attributes,
          ...(attributes.href
            ? { href: localHref(attributes.href, canonical) }
            : {}),
          ...(attributes.target === "_blank"
            ? { rel: "noopener noreferrer" }
            : {}),
        },
      }),
      img: (tagName, attributes) => ({
        tagName,
        attribs: { alt: "", ...attributes, loading: "lazy", decoding: "async" },
      }),
      iframe: (tagName, attributes) => ({
        tagName,
        attribs: {
          title: "Video",
          ...attributes,
          loading: "lazy",
          referrerpolicy: "strict-origin-when-cross-origin",
        },
      }),
    },
  });
}

export default function RichContent({
  html,
  canonical,
  className = "",
}: {
  html: string;
  canonical: string;
  className?: string;
}) {
  return (
    <div
      className={`rich-content ${className}`}
      dangerouslySetInnerHTML={{ __html: sourceMarkup(html, canonical) }}
    />
  );
}
