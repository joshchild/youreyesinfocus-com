import homepage from "../../data/homepage.json";
import guide from "../../data/keratoconus.json";
import type { PageRecord } from "../content";
import PhotoFrame from "./photo-frame";
import RichContent from "./rich-content";
import styles from "./keratoconus-view.module.css";

const { address, contacts } = homepage.footer.location;
const phone = contacts.find((item) => item.href?.startsWith("tel:"));

export default function KeratoconusView({ page }: { page: PageRecord }) {
  const { image, heroHtml, bodyHtml, canonical } = page;

  return (
    <article className={styles.page}>
      <header className="interior-hero">
        <div className={`shell interior-heading ${styles.hero}`}>
          <div>
            <p className="eyebrow">{page.eyebrow}</p>
            <h1>{page.title}</h1>
            {heroHtml && <RichContent html={heroHtml} canonical={canonical} />}
            <div className={styles.actions}>
              <a className="action action-dark" href={homepage.booking.link.href} target="_blank" rel="noopener noreferrer">
                Request a Consultation
              </a>
              {phone?.href && (
                <a className="text-link" href={phone.href}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 3h4l2 5-3 2a16 16 0 0 0 7 7l2-3 5 2v4a2 2 0 0 1-2 2A19 19 0 0 1 2 5a2 2 0 0 1 2-2Z" />
                  </svg>
                  {phone.value}
                </a>
              )}
            </div>
          </div>
          {image && (
            <PhotoFrame path={page.path} className={styles.photo}>
              <img src={image.src} alt={image.alt} width={image.width} height={image.height} fetchPriority="high" />
            </PhotoFrame>
          )}
        </div>
      </header>
      <section className={`shell ${styles.options}`} id="page-content" aria-labelledby="options-heading">
        <h2 id="options-heading">{guide.optionsHeading}</h2>
        <RichContent html={bodyHtml} canonical={canonical} />
        <div className={styles.cards}>
          {guide.options.map(({ name, href, description, icon }) => (
            <a key={href} href={href}>
              <img className="icon-wash" src={`/images/icons/${icon}.svg`} alt="" width={68} height={64} />
              <h3>{name}</h3>
              <p>{description}</p>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h16m-7-7 7 7-7 7" />
              </svg>
            </a>
          ))}
        </div>
        <aside className={styles.note} aria-labelledby="progression-heading">
          <h3 id="progression-heading">{guide.progression.question}</h3>
          <p>{guide.progression.answer}{" "}
            <a href={guide.progression.href}>{guide.progression.label}</a>
          </p>
        </aside>
      </section>
      <section className={styles.visit} aria-labelledby="visit-heading">
        <div className={`shell ${styles.split}`}>
          <div>
            <h2 id="visit-heading">{guide.visitHeading}</h2>
            <p>
              Meet <a href="/dr-caitlin-morrison/">Dr. Caitlin Morrison</a> and{" "}
              <a href="/dr-kaci-kramer-oldroyd/">Dr. Kaci Kramer Oldroyd</a>.
            </p>
            <a href={address.href} target="_blank" rel="noopener noreferrer">
              {address.lines[0]}<br />{address.lines[1]}
            </a>
          </div>
          <div>
            {guide.questions.map(({ question, answer, href, label }) => (
              <div className={styles.question} key={href}>
                <h3>{question}</h3>
                <p>{answer}</p>
                <a className="text-link" href={href}>{label}</a>
              </div>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
