"use client";

import { useEffect } from "react";

const excluded = new Set([
  "/patient-forms/",
  "/referring-physicians/",
  "/share-your-story/",
  "/thank-you/",
]);

function skipTracking(path) {
  // Both original Contact Us rules match page views starting with /contact,
  // including the double-vision service page. Keep them out until corrected.
  return excluded.has(path) || path.startsWith("/contact");
}

export function installAnalytics(browser, siteUrl, measurementId) {
  const { document, location } = browser;
  if (location.origin !== new URL(siteUrl).origin || browser.gtag) return;
  if (browser.navigator.globalPrivacyControl || browser[`ga-disable-${measurementId}`]) return;

  // Only exported content has a canonical URL. Never report arbitrary 404 paths.
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (!canonical) return;
  const page = new URL(canonical);
  if (page.origin !== location.origin || skipTracking(page.pathname) || skipTracking(location.pathname)) return;
  if (document.querySelector('script[src*="googletagmanager.com/"]')) return;
  if (document.querySelector('form:not([method="dialog"]), input, textarea, [contenteditable="true"]')) return;

  // Keep form fields, query strings and referrer paths out of page reports.
  const referrer = /^https?:\/\//.test(document.referrer)
    ? new URL(document.referrer).origin
    : "";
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
    ads_data_redaction: true,
    page_location: page.origin + page.pathname,
    page_referrer: referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  browser.gtag("js", new Date());

  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = `https://www.googletagmanager.com/gtm.js?id=${measurementId}`;
  document.head.appendChild(script);
}

export default function GoogleAnalytics({ siteUrl, measurementId }) {
  useEffect(() => {
    installAnalytics(window, siteUrl, measurementId);
  }, [siteUrl, measurementId]);
  return null;
}
