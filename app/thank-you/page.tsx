import type { Metadata } from "next";
import homepage from "../../data/homepage.json";
import { siteUrl } from "../site";
import PhotoFrame from "../components/photo-frame";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Thank You | In Focus",
  description:
    "We’ve received your appointment request. Here’s what to expect next and how to reach our Scottsdale office.",
  alternates: { canonical: new URL("/thank-you/", siteUrl) },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ThankYouPage() {
  const phone = homepage.footer.location.contacts.find((item) =>
    item.href?.startsWith("tel:"),
  );

  return (
    <main id="main" tabIndex={-1} className={`shell ${styles.confirmation}`}>
      <div className={styles.message}>
        <p className={styles.status}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="10" fill="currentColor" />
            <path d="m5.6 10 3 3 5.8-6" fill="none" stroke="var(--paper)"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Request received
        </p>
        <h1>Thank you!</h1>
        <p className={styles.next}>
          Our team will review your appointment request and reach out to find a
          time that works for you.
        </p>
        <div className={styles.actions}>
          <a className={styles.guide} href={homepage.visit.href} aria-label={homepage.visit.title}>
            What to expect
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </a>
          <a className="text-link" href="/">Back to home</a>
        </div>
        {phone?.href && (
          <p className={styles.contact}>
            Questions? <a href={phone.href}>Call {phone.value}</a> or{" "}
            <a href={phone.href.replace("tel:", "sms:")}>text us</a>.
          </p>
        )}
      </div>
      <a className={styles.office} href="/our-office/">
        <PhotoFrame path="/thank-you/">
          <img
            src="/images/migrated/pages/yeifartboard-95-fda872b507.webp"
            alt="The reception desk at In Focus."
            width="800"
            height="800"
            fetchPriority="high"
          />
        </PhotoFrame>
        <span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.8" />
          </svg>
          Our Scottsdale office
        </span>
      </a>
    </main>
  );
}
