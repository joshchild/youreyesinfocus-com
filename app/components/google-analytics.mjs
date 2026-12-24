"use client";

import { useEffect } from "react";
import { consumeSubmission } from "../thank-you/lead-event.mjs";
import { cleanLandingUrl } from "./campaign-attribution.mjs";

const confirmationPath = "/thank-you/";

export function installAnalytics(browser, siteUrl, measurementId) {
  const { document, location } = browser;
  const confirmation = location.pathname === confirmationPath;
  const submitted = confirmation ? consumeSubmission(browser) : false;
  if (submitted === null || !measurementId) return;
  if (location.origin !== new URL(siteUrl).origin || browser.gtag) return;
  if (browser.navigator.globalPrivacyControl || browser[`ga-disable-${measurementId}`]) return;

  // Only exported content has a canonical URL. Never report arbitrary 404 paths.
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (!canonical) return;
  const page = new URL(canonical);
  if (confirmation !== (page.pathname === confirmationPath)) return;
  if (page.origin !== location.origin) return;
  if (document.querySelector('script[src*="googletagmanager.com/"]')) return;
  if (document.querySelector(
    'form:not([method="dialog"]), input, textarea, [contenteditable="true"], iframe[src*="forms.monday.com/"]',
  )) return;

  // Linked Ads can read document.referrer independently of page_referrer.
  const referrer = /^https?:\/\//.test(document.referrer)
    ? new URL(document.referrer).origin
    : "";
  const safeReferrer = !document.referrer || document.referrer === referrer + "/";
  if (!confirmation && !safeReferrer) return;
  const hadDetails = Boolean(location.search || location.hash);
  const campaign = confirmation ? { search: "", hasClick: false } : cleanLandingUrl(browser);
  if (!campaign) return;
  browser.dataLayer ??= [];
  browser.gtag = function gtag() {
    browser.dataLayer.push(arguments);
  };
  // The original tag has an Ads destination. Do not grant advertising consent.
  browser.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  // Set page details before the tag initializes its automatic page view.
  browser.gtag("set", {
    ads_data_redaction: !campaign.hasClick,
    page_location: page.origin + page.pathname + campaign.search,
    page_referrer: confirmation ? "" : referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  browser.gtag("js", new Date());

  // GA4 derives appointment_scheduled from this page view. Even a config with
  // send_page_view:false can start linked Ads and include document.referrer.
  // Load the library on plain visits, but only activate it for a clean redirect.
  if (!confirmation || (submitted && safeReferrer)) {
    // On Back/Forward, Google can replay a view with the raw URL. Suppress
    // reporting in that restored document if it could repeat an appointment
    // or expose query/fragment data. A new document gets its own window.
    browser.addEventListener("pageshow", (event) => {
      if (event.persisted && (confirmation || hadDetails || location.search || location.hash)) {
        browser[`ga-disable-${measurementId}`] = true;
      }
    }, { capture: true });

    // Two legacy Contact Us events match page_path starting with "/contact".
    // Use a relative path for that field until both rules are retired. GA4
    // still reports the full canonical URL from page_location above.
    const contactPath = page.pathname.startsWith("/contact") || location.pathname.startsWith("/contact");
    browser.gtag("config", measurementId, {
      send_page_view: true,
      allow_enhanced_conversions: false,
      ...(contactPath ? { page_path: page.pathname.slice(1) } : {}),
    });
  }

  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
}

export default function GoogleAnalytics({ siteUrl, measurementId }) {
  useEffect(() => {
    installAnalytics(window, siteUrl, measurementId);
  }, [siteUrl, measurementId]);
  return null;
}
