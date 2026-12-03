import homepage from "../../data/homepage.json";
import type { PageRecord } from "../content";
import RichContent from "./rich-content";
import ServiceCarousel from "./service-carousel";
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
      <header className={styles.hero}>
        <div className={`shell ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h1>{title}</h1>
            <p className={styles.heroIntro}>{homepage.hero.intro}</p>
            <div className={styles.heroActions}>
              <a
                className="action action-lilac"
                href={booking.link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {booking.link.label}
              </a>
              {heroHtml && <RichContent html={heroHtml} canonical={canonical} />}
            </div>
          </div>
        </div>
        {image && (
          <div className={styles.heroMedia}>
            <img
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              fetchPriority="high"
              decoding="async"
            />
          </div>
        )}
      </header>

      <section
        className={styles.directory}
        id="page-content"
        aria-labelledby="services-directory-title"
      >
        <div className="shell">
          <div className={styles.directoryIntro}>
            <p className="eyebrow">Explore your options</p>
            <h2 id="services-directory-title">Specialty contact lens <span>services</span></h2>
            <p>
              Explore options for irregular corneas, double vision, and other unique vision needs.
            </p>
          </div>
          <ServiceCarousel>
            <RichContent
              html={bodyHtml}
              canonical={canonical}
              className={styles.directoryGrid}
            />
          </ServiceCarousel>
        </div>
      </section>

      <section className={styles.visit} aria-labelledby="services-visit-title">
        <div className={`shell ${styles.visitInner}`}>
          <img
            className={styles.visitImage}
            src={approach.image.src}
            srcSet={`${approach.image.mediumSrc} ${approach.image.mediumWidth}w, ${approach.image.src} ${approach.image.width}w`}
            sizes="(max-width: 760px) 90vw, (max-width: 1400px) 43vw, 600px"
            alt={approach.image.alt}
            width={approach.image.width}
            height={approach.image.height}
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
        </div>
      </section>
    </article>
  );
}
