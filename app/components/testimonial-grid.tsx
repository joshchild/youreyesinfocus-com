import sanitizeHtml from "sanitize-html";
import TestimonialDialog from "./testimonial-dialog";
import TestimonialVideo from "./testimonial-video";
import RichContent from "./rich-content";
import styles from "./testimonial-grid.module.css";

const sentenceSegmenter = new Intl.Segmenter("en-US", { granularity: "sentence" });
const excerptLimit = 235;

const videos = [
  { title: "Keratoconus", slug: "keratoconus" },
  { title: "Dry Eye and Retinal Disorder", slug: "dry-eye-retinal-disorder" },
  { title: "Radial Keratotomy", slug: "radial-keratotomy", hdr: true },
];

function plainText(html: string) {
  return sanitizeHtml(html.replace(/<br\s*\/?\s*>|<\/p>/gi, " "), {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&(?:amp|lt|gt);/g, (entity) => {
      if (entity === "&amp;") return "&";
      return entity === "&lt;" ? "<" : ">";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function preview(text: string) {
  if (text.length <= excerptLimit) return text;

  let sentenceEnd = 0;
  for (const { index, segment } of sentenceSegmenter.segment(text)) {
    const sentence = segment.trimEnd();
    const end = index + sentence.length;
    if (end > excerptLimit + 25 || (end > excerptLimit && sentenceEnd >= 95)) break;
    if (/[.!?][”’"')]*$/.test(sentence) &&
        !/\b(?:Dr|Mr|Mrs|Ms|St|vs|[A-Z])\.$/.test(sentence)) {
      sentenceEnd = end;
    }
  }

  if (sentenceEnd) return text.slice(0, sentenceEnd);

  const fragment = text.slice(0, excerptLimit + 1);
  const clause = [...fragment.matchAll(/[,;:—](?=\s)/g)].pop();
  const end = clause && clause.index >= 135 ? clause.index : fragment.lastIndexOf(" ");
  return text.slice(0, end > 0 ? end : excerptLimit).trimEnd() + "…";
}

export default function TestimonialGrid({
  html,
  canonical,
}: {
  html: string;
  canonical: string;
}) {
  const quotes: { author: string; body: string; text: string }[] = [];
  // The migration groups written testimonials into rows that contain only blockquotes.
  const remaining = html.replace(/<section\b[^>]*>[\s\S]*?<\/section>/gi, (section) => {
    const matches = [...section.matchAll(/<blockquote>([\s\S]*?)<\/blockquote>/gi)];
    const leftover = section
      .replace(/<blockquote>[\s\S]*?<\/blockquote>/gi, "")
      .replace(/<\/?(?:section|div)\b[^>]*>/gi, "")
      .trim();
    if (!matches.length || leftover) return section;

    const row = matches.map(([, content]) => {
      const bodyEnd = content.lastIndexOf("</p>") + "</p>".length;
      const body = content.slice(0, bodyEnd);
      return { author: plainText(content.slice(bodyEnd)), body, text: plainText(body) };
    });
    if (row.some(({ author, text }) => !author || !text)) return section;

    quotes.push(...row);
    return "";
  });

  return (
    <>
      <section className={styles.videoSection} aria-labelledby="video-testimonials">
        <h2 id="video-testimonials">Video testimonials</h2>
        <div className={styles.videoGrid}>
          {videos.map((video) => <TestimonialVideo key={video.slug} {...video} />)}
        </div>
        {remaining.trim() && (
          <RichContent html={remaining} canonical={canonical} className={styles.videoEmbeds} />
        )}
      </section>
      {quotes.length > 0 && (
        <section className={styles.section} aria-labelledby="written-testimonials">
          <h2 id="written-testimonials">Written testimonials</h2>
          <div className={styles.grid}>
            {quotes.map(({ author, body, text }, index) => {
              const excerpt = preview(text);
              return (
                <figure key={index} className={styles.card}>
                  <blockquote><p>{excerpt}</p></blockquote>
                  <figcaption className={styles.cardFooter}>
                    <span>{author}</span>
                    {excerpt !== text && (
                      <TestimonialDialog author={author}>
                        <RichContent html={body} canonical={canonical} />
                      </TestimonialDialog>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
