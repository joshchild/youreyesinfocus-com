import type { Metadata } from "next";
import homepage from "../data/homepage.json";
import pool from "../data/homepage-testimonials.json";
import "./home.css";
import { localHref } from "./routing";
import Testimonials from "./components/testimonials";
import PhotoFrame from "./components/photo-frame";
import Blog from "./components/blog";
import { allowIndexing, siteUrl } from "./site";

const title = "Scleral & Specialty Contact Lenses in Scottsdale | In Focus";
const description =
  "In Focus in Scottsdale, AZ, offers custom scleral and specialty contact lenses for irregular corneas, severe dry eyes, double vision, and other vision needs.";
const shareImage = allowIndexing
  ? { url: "/images/social-preview.jpg", width: 1200, height: 630 }
  : {
      url: "https://youreyesinfocus.com/wp-content/uploads/2024/03/photo3.jpg",
      width: 1600,
      height: 990,
    };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteUrl },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "In Focus",
    title,
    description,
    url: siteUrl,
    images: [
      {
        ...shareImage,
        alt: "A woman holds a white eye occluder over one eye during an exam.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [shareImage.url],
  },
};

const practice = {
  "@context": "https://schema.org",
  "@type": "MedicalClinic",
  "@id": `${siteUrl}#practice`,
  name: "In Focus",
  url: siteUrl,
  telephone: "+1-480-420-4243",
  faxNumber: "+1-480-454-8746",
  address: {
    "@type": "PostalAddress",
    streetAddress: "7301 E. 2nd St., Suite 202",
    addressLocality: "Scottsdale",
    addressRegion: "AZ",
    postalCode: "85251",
    addressCountry: "US",
  },
};

export default function HomePage() {
  const { hero, featured, approach, fullServices, navigation, booking, visit } = homepage;
  const servicesHref = localHref(fullServices.link.href);
  const doctors = [
    { name: "Dr. Caitlin Morrison", href: "/dr-caitlin-morrison/", photo: "/images/migrated/pages/image-28-7eff20d3b2.webp" },
    { name: "Dr. Kaci Kramer Oldroyd", href: "/dr-kaci-kramer-oldroyd/", photo: "/images/migrated/pages/yeifartboard-148-8e5d1f97ba.webp" },
  ];

  return (
    <>
      <main className="home" id="main" tabIndex={-1}>
        <section className="shell home-lead" aria-labelledby="hero-title">
          <div className="lead-copy">
            <div>
              <p className="home-location"><i aria-hidden="true" /> Scottsdale, Arizona</p>
              <h1 id="hero-title">{hero.title}</h1>
            </div>
            <div className="lead-aside">
              <p>{hero.intro}</p>
              <div className="home-actions">
                <a
                  className="action action-dark"
                  href={navigation.booking.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {navigation.booking.label}
                </a>
                <a className="home-link" href={servicesHref}>{hero.links[0].label}</a>
              </div>
            </div>
          </div>

          <div className="lead-photos">
            <a className="photo-tile office-tile" href="/our-office/">
              <img src={hero.officePhoto.src} alt={hero.officePhoto.alt} width={800} height={800} />
              <span className="photo-tag"><i aria-hidden="true" /> Our Office</span>
            </a>
            <a className="photo-tile portrait-tile" href="/scleral-contact-lenses/">
              <img src={hero.portrait.src} srcSet="/images/services-background-medium.webp 640w, /images/services-background.webp 1200w"
                sizes="(max-width: 700px) 59vw, 64vw" alt={hero.portrait.alt} width={1200} height={742} fetchPriority="high" />
              <span className="portrait-label">Scleral Contact Lenses</span>
            </a>
          </div>
          <nav className="home-shortcuts" aria-label="Patient resources">
            <span>Patient resources</span>
            <a href={visit.href}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4" />
              </svg>
              What to expect
            </a>
            <a href="/out-of-town-patients/">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" />
              </svg>
              Out-of-town patients
            </a>
            <a href="/patient-stories/">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-5a9 9 0 1 1 16.6-4.5ZM8 10h8m-8 4h5" />
              </svg>
              Patient stories
            </a>
            <a href={localHref(hero.links[1].href)}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M5 7h14l1.5 12a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2L5 7Zm4 2V6a3 3 0 0 1 6 0v3" />
              </svg>
              {hero.links[1].label}
            </a>
          </nav>
        </section>

        <section className="home-approach shell" aria-labelledby="approach-title">
          <p className="home-label">{approach.eyebrow}</p>
          <div>
            <h2 id="approach-title">{approach.title}</h2>
            <p className="approach-intro">{approach.description}</p>
            <div className="home-doctors">
              {doctors.map(doctor => (
                <a href={doctor.href} key={doctor.href}>
                  <img src={doctor.photo} alt="" width={48} height={48} loading="lazy" />
                  {doctor.name}
                </a>
              ))}
            </div>
          </div>
        </section>

        <Testimonials
          title={homepage.testimonials.title}
          initialItems={Object.values(pool).flatMap(group => group.slice(0, 2))}
        />

        <section className="home-services shell" aria-labelledby="featured-title">
          <div className="home-section-intro">
            <h2 id="featured-title">{featured.title}</h2>
            <p>{featured.intro}</p>
          </div>
          <div className="home-service-grid">
            {featured.items.map((item, index) => (
              <article className="home-service-card" key={item.link.href}>
                {index === 1 && <img className="service-backdrop" src={hero.image.src} alt={hero.image.alt} width={1400} height={866} loading="lazy" />}
                <img className="lens-icon icon-wash" src={item.image.src} alt="" width={100} height={100} loading="lazy" />
                <div className="service-text">
                  <h3><a href={localHref(item.link.href)}>{item.title}</a></h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
          <details className="home-directory">
            <summary>{fullServices.eyebrow}</summary>
            <p>{fullServices.description}</p>
            <a href={servicesHref} className="home-link">View all services</a>
          </details>
        </section>

        <section className="home-visit" aria-labelledby="visit-title">
          <div className="shell visit-layout">
            <div>
              <h2 id="visit-title">{visit.title}</h2>
              <a className="home-link" href={visit.href}>Read the patient guide</a>
            </div>
            <div className="visit-steps">
              {visit.steps.map((step, index) => (
                <details name="visit-steps" key={step.title} open={index === 0}>
                  <summary>{step.title}</summary><p>{step.copy}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <Blog />

        <section className="shell home-booking" aria-labelledby="booking-title">
          <div>
            <h2 id="booking-title">{booking.title}</h2>
            <div className="home-actions">
              <a
                className="action action-lilac"
                href={booking.link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {booking.link.label}
              </a>
              <a href={localHref(approach.link.href)} className="home-link">{approach.link.label}</a>
            </div>
          </div>
          <PhotoFrame path="/">
            <img
              src={approach.image.src}
              srcSet={`${approach.image.mediumSrc} ${approach.image.mediumWidth}w, ${approach.image.src} ${approach.image.width}w`}
              sizes="(max-width: 520px) 82vw, (max-width: 1400px) 37vw, 500px"
              alt={approach.image.alt}
              width={approach.image.width}
              height={approach.image.height}
              loading="lazy"
              decoding="async"
            />
          </PhotoFrame>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(practice) }} />
    </>
  );
}
