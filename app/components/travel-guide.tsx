import homepage from "../../data/homepage.json";
import guide from "../../data/scottsdale-guide.json";
import type { PageRecord } from "../content";
import GuidePlaces from "./guide-places";
import styles from "./travel-guide.module.css";

const { address, contacts } = homepage.footer.location;
const phone = contacts.find((contact) => contact.href?.startsWith("tel:"));
const licenses: Record<string, string> = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  Unsplash: "https://unsplash.com/license",
};

function Pin() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.8" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19 19 5M6 5h13v13" />
    </svg>
  );
}

function PhotoCredits() {
  const credits = [guide.coverCredit, ...guide.places.map((place) => place.credit)];
  return (
    <details className={styles.credits}>
      <summary>Photo credits</summary>
      <p>Photos were cropped, resized and converted to WebP. Each photo retains the license listed below.</p>
      <ul>
        {credits.map(({ title, author, source, license }) => (
          <li key={source}>
            <a href={source}>{title}</a> by {author} (<a href={licenses[license]}>{license}</a>)
          </li>
        ))}
      </ul>
    </details>
  );
}

function VisitInfo() {
  return (
    <section id="plan-your-visit" className={styles.visit} aria-labelledby="visit-heading">
      <div className={`shell ${styles.visitInner}`}>
        <div>
          <p className="eyebrow">In Focus • Old Town Scottsdale</p>
          <h2 id="visit-heading">Plan your visit</h2>
          <address>
            {address.lines.map((line) => <span key={line}>{line}</span>)}
          </address>
          <a className="action action-dark" href={address.href}>
            Get directions <Arrow />
          </a>
        </div>
        <div className={styles.advice}>
          <h3>Before you book travel</h3>
          <p>
            Contact lens fittings can take several visits. Call us
            {phone?.href && <> at <a href={phone.href}>{phone.value}</a></>} to confirm
            your dates and ask how much time to set aside. Here’s{" "}
            <a href="/specialty-lenses-what-to-expect/">what to expect at your visit</a>.
          </p>
          <h3>Getting around Old Town</h3>
          <p>
            Use the <a href="https://oldtownscottsdaleaz.com/get-around/public-parking/">public parking map</a>{" "}
            to find a garage near your stops. If you have time between appointments,
            the <a href="https://oldtownscottsdaleaz.com/get-around/old-town-map/">Old Town walking map</a>{" "}
            shows public art and historic sites along the way.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function TravelGuide({ page }: { page: PageRecord }) {
  const { image, title, eyebrow } = page;

  return (
    <article className={styles.guide}>
      <header className={styles.hero}>
        {image && (
          <picture>
            <source media="(max-width: 640px)" srcSet="/images/scottsdale/sonoran-sunset-mobile.webp" />
            <img src={image.src} alt={image.alt} width={image.width} height={image.height} fetchPriority="high" />
          </picture>
        )}
        <div className={`shell ${styles.heroInner}`}>
          <p className="eyebrow">
            <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true">
              <path d="M1 19h32M6 23h22M9 19a8 8 0 0 1 16 0M17 3v4M6 7l3 3m19-3-3 3M2 13l3 1m27-1-3 1" />
            </svg>
            {eyebrow}
          </p>
          <h1>{title}</h1>
          <p className={styles.intro}>
            Coming to see us in Old Town? Find a place to stay, grab lunch near the office,
            or head out for a morning among the saguaros.
          </p>
          <div className={styles.actions}>
            <a className="action" href="#page-content">
              Explore the guide
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3v17m-7-7 7 7 7-7" />
              </svg>
            </a>
            <a href="#plan-your-visit"><Pin /> Office &amp; directions</a>
          </div>
        </div>
      </header>
      <section id="page-content" className={`shell ${styles.destinations}`} aria-labelledby="places-heading">
        <GuidePlaces
          places={guide.places.map((place) => ({
            category: place.category,
            card: (
              <article className={styles.card} key={place.image}>
                <img src={place.image} alt={place.alt} width="960" height="600" loading="lazy" decoding="async" />
                <div className={styles.cardBody}>
                  <p className={styles.location}>
                    <Pin /> {place.location} <span aria-hidden="true">·</span> {place.tip}
                  </p>
                  <h3>{place.title}</h3>
                  <p>{place.description}</p>
                  <a href={place.href} rel="noreferrer">{place.link}<Arrow /></a>
                </div>
              </article>
            ),
          }))}
        />
        <PhotoCredits />
      </section>
      <VisitInfo />
    </article>
  );
}
