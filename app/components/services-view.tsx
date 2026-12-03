import homepage from "../../data/homepage.json";
import type { PageRecord } from "../content";
import RichContent from "./rich-content";
import styles from "./services-view.module.css";

const visitQuestions = [
  {
    question: "What happens at a specialty lens visit?",
    answer: "See how the practice evaluates your vision and fits specialty contact lenses.",
    href: "/specialty-lenses-what-to-expect/",
    label: "What to expect",
  },
  {
    question: "Where can I find payment information?",
    answer: "Review the practice’s financing and payment information before your visit.",
    href: "/financing-payment-options/",
    label: "Financing and payment options",
  },
  {
    question: "What if I’m traveling to Scottsdale?",
    answer: "Find information for patients planning to travel to the practice.",
    href: "/out-of-town-patients/",
    label: "Out-of-town patient resources",
  },
];

export default function ServicesView({ page }: { page: PageRecord }) {
  const { image, eyebrow, title, heroHtml, canonical, bodyHtml } = page;
  const { approach, booking } = homepage;

  return (
    <article className={styles.services}>
      <header className={`shell ${styles.hero}`}>
        <div className={styles.heroCopy}>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          <div className={styles.heroActions}>
            <a
              className="action action-dark"
              href={booking.link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {booking.link.label}
            </a>
            {heroHtml && <RichContent html={heroHtml} canonical={canonical} />}
          </div>
        </div>
        {image && (
          <img
            className={styles.heroImage}
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            fetchPriority="high"
            decoding="async"
          />
        )}
      </header>

      <section
        className={styles.directory}
        id="page-content"
        aria-labelledby="services-directory-title"
      >
        <div className="shell">
          <h2 id="services-directory-title">Specialty contact lens services</h2>
          <RichContent
            html={bodyHtml}
            canonical={canonical}
            className={styles.directoryGrid}
          />
        </div>
      </section>

      <section className={`shell ${styles.visit}`} aria-labelledby="services-visit-title">
        <img
          className={styles.visitImage}
          src={approach.image.src}
          srcSet="/images/approach-medium.webp 440w, /images/approach.webp 800w"
          sizes="(max-width: 760px) 90vw, 44vw"
          alt={approach.image.alt}
          width={800}
          height={800}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.visitCopy}>
          <h2 id="services-visit-title">Planning your visit</h2>
          <div className={styles.questions}>
            {visitQuestions.map(({ question, answer, href, label }) => (
              <details key={href}>
                <summary>{question}</summary>
                <div className={styles.answer}>
                  <p>{answer}</p>
                  <a href={href}>{label}</a>
                </div>
              </details>
            ))}
          </div>
          <a className="action action-dark" href="/contact/">Contact Us</a>
        </div>
      </section>
    </article>
  );
}
