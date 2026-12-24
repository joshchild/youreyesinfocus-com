// URL values are untrusted, even in UTM fields. Accept public campaign labels
// built from marketing terms, never arbitrary names, search text or form data.
const campaignWords = new Set(`
  google googleads googlemaps googlebusinessprofile maps business profile gbp gmb
  bing microsoft microsoftads yahoo duckduckgo meta facebook fb instagram ig
  linkedin tiktok youtube yt pinterest reddit threads x twitter yelp nextdoor
  newsletter mailchimp email mail sms qr print local directory partner referral
  direct website web site social paid paidsocial paidsearch organic search
  cpc cpm ppc seo sem ads ad adgroup group display network video shopping
  performance max pmax demand gen campaign creative copy content keyword term
  headline description dynamic static sidebar footer
  feed stories reels map listing listings flyer partners postcard
  desktop mobile tablet text responsive image banner carousel link button cta
  exact broad phrase match generic brand branded nonbrand nonbranded non
  in focus infocus youreyesinfocus scottsdale phoenix arizona az us near me
  eye eyes vision care doctor optometrist optometry specialty specialist
  contact contacts lens lenses scleral fitting exam consultation book booking
  lenswear solutions general practice location service
  appointment appointments call office home page landing services new
  awareness leads lead traffic conversion conversions prospecting test qa
  promotion promo sale offer launch evergreen spring summer fall winter holiday
  jan feb mar apr may jun jul aug sep oct nov dec january february march april
  june july august september october november december q v a b c
`.trim().split(/\s+/));

const utmKeys = [
  "utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_term", "utm_content",
  "utm_source_platform", "utm_creative_format", "utm_marketing_tactic",
];
const clickKeys = ["gclid", "gbraid", "wbraid", "dclid"];

function isCampaignLabel(value) {
  if (value.length > 100 || !/^[a-z0-9 _|.-]+$/i.test(value)) return false;
  if (!/[a-z]/i.test(value) || value.replace(/\D/g, "").length > 6) return false;
  return value.toLowerCase().split(/[ _|.-]+/).every((part) =>
    campaignWords.has(part.replace(/\d{1,4}$/, "")) || /^(?:\d{1,3}|20\d{2})$/.test(part));
}

function isClickId(value) {
  // Google click identifiers are opaque and case-sensitive.
  if (!/^[A-Za-z0-9_-]{20,256}$/.test(value)) return false;
  // Reject phone numbers and dates, even when separated with dashes.
  const compact = value.replace(/[-_]/g, "");
  if (/\d{7}|patient|email|phone|diagnosis|medical|birth|dob\d|address/i.test(compact)) return false;
  return /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value);
}

export function cleanLandingUrl({ location, history, document }) {
  const input = new URLSearchParams(location.search);
  const allowed = new URLSearchParams();
  for (const key of [...utmKeys, ...clickKeys]) {
    const values = input.getAll(key);
    if (values.length !== 1) continue;
    const valid = clickKeys.includes(key) ? isClickId : isCampaignLabel;
    if (valid(values[0])) allowed.set(key, values[0]);
  }
  const hasClick = clickKeys.some((key) => allowed.has(key));
  if (hasClick && input.getAll("gclsrc").length === 1 && /^(aw|aw\.ds|ds|3p\.ds)$/.test(input.get("gclsrc"))) {
    allowed.set("gclsrc", input.get("gclsrc"));
  }

  // Ads reads location directly, including fragment parameters, even when
  // GA4 is given a different page_location. Clean it before loading either.
  const search = allowed.size ? "?" + allowed.toString() : "";
  const anchor = location.hash;
  const hash = /^#[\w-]+$/.test(anchor) && document.getElementById(anchor.slice(1)) ? anchor : "";
  if (location.search !== search || location.hash !== hash) {
    try {
      history.replaceState(history.state, "", location.pathname + search + hash);
    } catch {
      return null;
    }
    if (location.search !== search || location.hash !== hash) return null;
  }
  return { search, hasClick };
}
