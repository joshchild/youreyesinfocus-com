import type { Metadata } from "next";
import homepage from "../data/homepage.json";
import Booking from "./components/booking";
import { localHref } from "./routing";
import Testimonials from "./components/testimonials";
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
  const { hero, featured, approach, fullServices } = homepage;

  return (
    <>
      <main id="main" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-inner">
              <p className="eyebrow">{hero.eyebrow}</p>
              <h1 id="hero-title">{hero.title}</h1>
              <div className="hero-actions">
                {hero.links.map((link, index) => (
                  <a
                    className={`action ${index === 0 ? "action-lilac" : "action-invert"}`}
                    key={link.href}
                    href={localHref(link.href)}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
          <picture className="hero-picture">
            <source
              media="(max-width: 680px)"
              srcSet="/images/hero-mobile-small.webp 480w, /images/hero-mobile.webp 800w"
              sizes="100vw"
              width={800}
              height={600}
            />
            <img
              src={hero.image.src}
              srcSet="/images/hero-medium.webp 840w, /images/hero.webp 1400w"
              sizes="54vw"
              width={1400}
              height={866}
              alt={hero.image.alt}
              fetchPriority="high"
            />
          </picture>
        </section>

        <section
          className="featured section-space"
          aria-labelledby="featured-title"
        >
          <div className="shell">
            <div className="section-intro">
              <h2 id="featured-title">{featured.title}</h2>
              <p>{featured.intro}</p>
            </div>
            <div className="services-grid">
              {featured.items.map((service) => (
                <article className="service" key={service.title}>
                  <img
                    src={service.image.src}
                    alt={service.image.alt}
                    width={128}
                    height={128}
                    loading="lazy"
                    decoding="async"
                  />
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <a
                    className="text-link"
                    href={localHref(service.link.href)}
                    aria-label={`${service.link.label} about ${service.title}`}
                  >
                    {service.link.label}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div className="care section-space">
          <div className="shell care-layout">
            <section
              className="feature-story approach"
              aria-labelledby="approach-title"
            >
              <div className="story-image">
                <img
                  src={approach.image.src}
                  srcSet="/images/approach-medium.webp 440w, /images/approach.webp 800w"
                  sizes="(max-width: 680px) 91vw, (max-width: 1395px) 46vw, 632px"
                  alt={approach.image.alt}
                  width={800}
                  height={800}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="story-copy">
                <p className="eyebrow">{approach.eyebrow}</p>
                <h2 id="approach-title">{approach.title}</h2>
                <p>{approach.description}</p>
                <a
                  className="action action-dark"
                  href={localHref(approach.link.href)}
                >
                  {approach.link.label}
                </a>
              </div>
            </section>
            <section
              className="feature-story all-services"
              aria-labelledby="all-services-title"
            >
              <div className="story-copy">
                <p className="eyebrow">{fullServices.eyebrow}</p>
                <h2 id="all-services-title">{fullServices.title}</h2>
                <p>{fullServices.description}</p>
                <a
                  className="action action-lilac"
                  href={localHref(fullServices.link.href)}
                >
                  {fullServices.link.label}
                </a>
              </div>
              <div className="story-image">
                <img
                  src="/images/services-background.webp"
                  srcSet="/images/services-background-medium.webp 640w, /images/services-background.webp 1200w"
                  sizes="(max-width: 1395px) 46vw, 632px"
                  alt=""
                  width={1200}
                  height={742}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </section>
          </div>
        </div>

        <Testimonials testimonials={homepage.testimonials} />
        <Blog />

        <Booking />
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(practice) }}
      />
    </>
  );
}
