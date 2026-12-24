import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { parseHTML } from "linkedom";
import { installAnalytics } from "../app/components/google-analytics.mjs";

const site = "https://youreyesinfocus.com/";
const id = "G-L0GGETZXJT";

function visit(path) {
  const scripts = [];
  const events = new EventTarget();
  const location = new URL(path, site);
  const browser = {
    location,
    addEventListener: events.addEventListener.bind(events),
    history: {
      state: { page: 1 },
      replaceState(state, title, path) {
        assert.equal(state, this.state);
        location.href = new URL(path, location).href;
      },
    },
    navigator: {},
    document: {
      referrer: "https://www.google.com/",
      getElementById: (id) => id === "main" ? {} : null,
      querySelector(selector) {
        if (selector === 'link[rel="canonical"]') {
          return { href: new URL(location.pathname, site).href };
        }
        if (selector.startsWith("script[")) return scripts[0];
        return null;
      },
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script) },
    },
  };
  function show(persisted) {
    events.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
  }
  return { browser, scripts, show, install: () => installAnalytics(browser, site, id) };
}

test("every exported page supports one original tag, including aliases and unlisted pages", async (t) => {
  const out = new URL("../out/", import.meta.url);
  const files = await readdir(out, { recursive: true });
  const production = process.env.SITE_ALLOW_INDEXING === "true";
  const errors = new Set(["404.html", "404/index.html", "_not-found/index.html"]);
  const covered = new Set();
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    const html = await readFile(new URL(file, out), "utf8");
    const { document } = parseHTML(html);
    const path = "/" + file.replace(/index\.html$/, "");
    const { browser, install } = visit(path);
    // Exercise production eligibility against the actual markup without
    // executing third-party scripts or submitting any measurements.
    browser.document = document;
    install();
    install();
    const tags = document.querySelectorAll('script[src*="googletagmanager.com/"]');
    if (errors.has(file)) {
      assert.equal(tags.length, 0, path);
      continue;
    }
    const ids = html.match(/\b(?:G-[A-Z0-9]{10}|AW-\d+|GTM-[A-Z0-9]+)\b/g) ?? [];
    assert.deepEqual(ids, production ? [id] : [], path);
    assert.equal(tags.length, 1, path);
    assert.equal(tags[0].src, "https://www.googletagmanager.com/gtag/js?id=" + id, path);
    const confirmation = path === "/thank-you/";
    assert.equal(document.querySelector('meta[name="referrer"]')?.content,
      confirmation ? "no-referrer" : "strict-origin", path);
    const configs = browser.dataLayer.filter(([name]) => name === "config");
    assert.equal(configs.length, confirmation ? 0 : 1, path);
    const canonical = document.querySelector('link[rel="canonical"]').href;
    assert.equal(browser.dataLayer.find(([name]) => name === "set")[1].page_location, canonical, path);
    covered.add(path);
  }
  for (const path of ["/", "/contact/", "/thank-you/", "/blog/"]) assert.ok(covered.has(path), path);
  t.diagnostic(`Checked ${covered.size} site URLs including the conditional confirmation page`);
});

test("public documents initialize one Google tag without manual page views", () => {
  for (const path of [
    "/", "/our-office/", "/blog/", "/post/contact-lens-case-hygiene/",
    "/patient-forms/", "/referring-physicians/", "/share-your-story/",
  ]) {
    const { browser, scripts, install } = visit(path + "?extra=private#details");
    const existing = { event: "existing" };
    browser.dataLayer = [existing];
    install();
    install();
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://www.googletagmanager.com/gtag/js?id=" + id);
    assert.equal(scripts[0].referrerPolicy, "no-referrer");
    assert.equal(browser.dataLayer.length, 5);
    assert.equal(browser.dataLayer[0], existing);
    assert.deepEqual([...browser.dataLayer[1]], ["consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    }]);
    assert.deepEqual([...browser.dataLayer[2]], ["set", {
      ads_data_redaction: true,
      page_location: new URL(path, site).href,
      page_referrer: "https://www.google.com",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    }]);
    assert.equal(browser.dataLayer[3][0], "js");
    assert.deepEqual([...browser.dataLayer[4]], ["config", id, {
      send_page_view: true,
      allow_enhanced_conversions: false,
    }]);
  }
});

test("Contact and contact lens visits keep their canonical URL without matching the two legacy lead rules", () => {
  for (const [path, canonical] of [
    ["/contact/", "contact/"],
    ["/contact-lenses-for-double-vision/", "contact-lenses-for-double-vision/"],
    ["/contacts-for-double-vision/", "contact-lenses-for-double-vision/"],
  ]) {
    const { browser, scripts, install } = visit(path + "?extra=private#details");
    const query = browser.document.querySelector;
    browser.document.querySelector = (selector) =>
      selector === 'link[rel="canonical"]' ? { href: site + canonical } : query(selector);
    install();
    install();
    assert.equal(scripts.length, 1);
    const commands = browser.dataLayer.map((item) => [...item]);
    assert.deepEqual(commands.map(([name]) => name), ["consent", "set", "js", "config"]);
    assert.equal(commands[1][1].page_location, site + canonical);
    assert.deepEqual(commands[3], ["config", id, {
      send_page_view: true,
      allow_enhanced_conversions: false,
      page_path: canonical,
    }]);
    assert.doesNotMatch(JSON.stringify(commands), /private|details|ads_conversion|appointment_scheduled/);
  }
});

const sampleClick = "EAIaIQobChMI_Example-AdClick42Vx";
const campaign = "utm_source=google&utm_medium=cpc&utm_campaign=Scottsdale_Search";

test("campaign visits keep only validated marketing fields before either destination loads", () => {
  for (const key of ["gclid", "gbraid", "wbraid", "dclid"]) {
    const query = campaign + "&utm_id=ppc42&utm_term=contact+lenses&utm_content=text-ad" +
      "&utm_source_platform=google&utm_creative_format=video&utm_marketing_tactic=brand" +
      "&" + key + "=" + sampleClick + "&gclsrc=aw.ds";
    const { browser, scripts, install } = visit("/contact/?name=private&" + query +
      "&email=private%40example.org&phone=4805550101&note=private&gad_source=private#main");
    const expected = site + "contact/?" + query;
    browser.document.head.appendChild = (script) => {
      assert.equal(browser.location.href, expected + "#main");
      scripts.push(script);
    };
    install();
    install();
    assert.equal(scripts.length, 1);
    const [consent, settings, , config] = browser.dataLayer;
    assert.equal(consent[2].ad_storage, "denied");
    assert.equal(consent[2].ad_user_data, "denied");
    assert.equal(consent[2].ad_personalization, "denied");
    assert.equal(settings[1].page_location, expected);
    assert.equal(settings[1].ads_data_redaction, false);
    assert.equal(config[2].page_path, "contact/");
    assert.equal(config[2].allow_enhanced_conversions, false);
    assert.doesNotMatch(JSON.stringify(browser.dataLayer), /private|4805550101|#main/);
  }
});

test("unsafe values, duplicates, unrecognized fields and fragment IDs never reach the tag", () => {
  for (const unsafe of [
    "utm_term=Jane+Doe&utm_content=private%40example.org",
    "utm_term=contact+lenses+Jane&utm_content=480-555-0101",
    "utm_campaign=2026-01-01&utm_id=1234567890",
    "utm_campaign=brand&utm_campaign=private",
    "utm_medium=private%2540example.org&gad_source=private&gclsrc=aw.ds",
    "gclid=Jane%40example.org&gbraid=PatientAccountNumber12345",
    "gclid=JaneSmith_480-555-0101&wbraid=JaneSmithDOB01011990",
    "gbraid=Jane_Doe_01-16-1985_Scottsdale",
    "gclid=" + sampleClick + "&gclid=private",
    "wbraid=12345678901234567890&dclid=phone4805550101",
    "note=private#gbraid=" + sampleClick,
    "gclid=" + "A".repeat(260) + "a1",
  ]) {
    const { browser, install } = visit("/?utm_source=google&" + unsafe);
    install();
    assert.equal(browser.location.href, site + "?utm_source=google", unsafe);
    assert.equal(browser.dataLayer[1][1].page_location, site + "?utm_source=google");
    assert.equal(browser.dataLayer[1][1].ads_data_redaction, true);
  }
});

test("recognized multiword labels survive normalization and aliases keep canonical attribution", () => {
  const { browser, install } = visit("/contacts-for-double-vision/?utm_campaign=Scottsdale%20%7C%20Non-Brand&utm_medium=Paid%20Search");
  const query = browser.document.querySelector;
  browser.document.querySelector = (selector) => selector === 'link[rel="canonical"]'
    ? { href: site + "contact-lenses-for-double-vision/" } : query(selector);
  install();
  const settings = browser.dataLayer[1][1];
  const reported = new URL(settings.page_location);
  assert.equal(reported.pathname, "/contact-lenses-for-double-vision/");
  assert.equal(reported.searchParams.get("utm_campaign"), "Scottsdale | Non-Brand");
  assert.equal(reported.searchParams.get("utm_medium"), "Paid Search");
  assert.equal(browser.location.pathname, "/contacts-for-double-vision/");
  assert.equal(settings.ads_data_redaction, true);
});

test("campaign cleanup fails closed and respects opt-outs, form protections and full referrers", () => {
  for (const setup of [
    (b) => { b.history.replaceState = () => { throw new Error("unavailable"); }; },
    (b) => { b.history.replaceState = () => {}; },
    (b) => { b.navigator.globalPrivacyControl = true; },
    (b) => { b["ga-disable-" + id] = true; },
    (b) => { b.document.referrer = "https://outside.example/private/path?name=private"; },
    (b) => { b.document.querySelector = (s) => s.startsWith("script") ? null : { href: site }; },
  ]) {
    const { browser, install, scripts } = visit("/?" + campaign + "&gclid=" + sampleClick + "&name=private");
    setup(browser);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("only marked redirects enable the page view behind appointment_scheduled", () => {
  for (const [query, referrer, submitted] of [
    ["", "", false],
    ["?utm_medium=cpc", "", false],
    ["?" + campaign + "&gclid=" + sampleClick, "", false],
    ["?submitted=1&" + campaign + "&gclid=" + sampleClick, "https://forms.monday.com/", true],
    ["?submitted=0", "", false],
    ["?submitted=11", "", false],
    ["?submitted=1&submitted=0", "", false],
    ["#submitted=1", "", false],
    ["?submitted=1", "https://forms.monday.com/path?private", false],
    ["?submitted=1", "", true],
    ["?submitted=1&extra=private#details", "https://forms.monday.com/", true],
  ]) {
    const { browser, scripts, install } = visit("/thank-you/" + query);
    const clean = site + "thank-you/";
    browser.document.referrer = referrer;
    browser.document.head.appendChild = (script) => {
      assert.equal(browser.location.href, clean);
      scripts.push(script);
    };
    install();
    install();
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://www.googletagmanager.com/gtag/js?id=" + id);
    assert.equal(scripts[0].referrerPolicy, "no-referrer");
    const commands = browser.dataLayer.map((item) => [...item]);
    assert.deepEqual(commands.map(([name]) => name),
      submitted ? ["consent", "set", "js", "config"] : ["consent", "set", "js"]);
    assert.equal(commands[0][2].ad_user_data, "denied");
    assert.equal(commands[1][1].page_location, clean);
    assert.equal(commands[1][1].page_referrer, "");
    assert.equal(commands[1][1].ads_data_redaction, true);
    assert.doesNotMatch(JSON.stringify(commands), /utm_|gclid|Example-AdClick/);
    if (submitted) {
      assert.deepEqual(commands[3], ["config", id, {
        send_page_view: true,
        allow_enhanced_conversions: false,
      }]);
    }
    assert.doesNotMatch(JSON.stringify(commands), /private|submitted|details|generate_lead/);
    const refresh = visit(browser.location.href);
    refresh.browser.document.referrer = "";
    refresh.install();
    assert.equal(refresh.browser.dataLayer.some(([name]) => name === "config"), false);
  }
});

test("a cached return cannot replay an appointment or expose the raw URL", () => {
  const disabled = "ga-disable-" + id;
  for (const [path, suppress] of [
    ["/thank-you/?submitted=1", true],
    ["/contact/?extra=private", true],
    ["/blog/#details", true],
    ["/contact/", false],
    ["/", false],
  ]) {
    const { browser, install, show, scripts } = visit(path);
    browser.document.referrer = "";
    // Model the tag registering its own restore listener as soon as it loads.
    const states = [];
    browser.document.head.appendChild = (script) => {
      scripts.push(script);
      browser.addEventListener("pageshow", () => states.push(Boolean(browser[disabled])));
    };
    install();
    show(false);
    show(true);
    show(true);
    assert.deepEqual(states, [false, suppress, suppress], path);
    assert.equal(scripts.length, 1);
    assert.equal(browser.dataLayer.filter(([name]) => name === "config").length, 1);
  }
  const fresh = visit("/thank-you/?submitted=1");
  fresh.browser.document.referrer = "";
  fresh.install();
  assert.equal(fresh.browser[disabled], undefined);
  assert.equal(fresh.browser.dataLayer.filter(([name]) => name === "config").length, 1);
});

test("a fragment added after initial load is protected on restore", () => {
  const { browser, install, show } = visit("/contact/");
  install();
  browser.location.hash = "#details";
  show(true);
  assert.equal(browser["ga-disable-" + id], true);
});

test("confirmation tracking fails closed and respects privacy and preview settings", () => {
  for (const setup of [
    (b) => { b.history.replaceState = () => { throw new Error("blocked"); }; },
    (b) => { b.history.replaceState = () => {}; },
    (b) => { b.navigator.globalPrivacyControl = true; },
    (b) => { b["ga-disable-" + id] = true; },
    (b) => { b.document.querySelector = () => ({ href: site }); },
    (b) => { b.document.querySelector = () => ({ href: site + "thank-you/" }); },
  ]) {
    const { browser, scripts, install } = visit("/thank-you/?submitted=1");
    setup(browser);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
  for (const origin of [site, "http://127.0.0.1:3000/", "https://youreyesinfocus-com.web.app/"]) {
    const { browser, scripts } = visit(origin + "thank-you/?submitted=1");
    installAnalytics(browser, site, origin === site ? null : id);
    assert.equal(browser.location.href, origin + "thank-you/");
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("skip localhost and Firebase preview domains", () => {
  for (const url of [
    "http://127.0.0.1:3000/",
    "https://youreyesinfocus-com.web.app/",
    "https://youreyesinfocus-com--preview.web.app/",
  ]) {
    const { browser, scripts, install } = visit(url);
    install();
    assert.equal(scripts.length, 0, url);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("skip data entry pages, protected aliases and existing Google tag scripts", () => {
  for (const block of [
    (selector) => selector.startsWith("form"),
    (selector) => selector.startsWith("script"),
    (selector) => selector === 'link[rel="canonical"]',
  ]) {
    const { browser, scripts, install } = visit("/our-office/");
    const query = browser.document.querySelector;
    browser.document.querySelector = (selector) =>
      block(selector) ? { href: site + "thank-you/" } : query(selector);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("adding a form to an informational page disables tracking", () => {
  for (const field of ['<input>', '<textarea></textarea>', '<form></form>',
    '<iframe src="https://forms.monday.com/forms/test"></iframe>']) {
    const { browser, install } = visit("/contact/");
    const { document } = parseHTML(`<html><head><link rel="canonical" href="${site}contact/"></head><body>${field}</body></html>`);
    browser.document = document;
    install();
    assert.equal(browser.dataLayer, undefined, field);
    assert.equal(document.querySelector("script"), null, field);
  }
});

test("skip missing canonicals, opt-outs and previously installed tags", () => {
  for (const setup of [
    (b) => { b.document.querySelector = () => null; },
    (b) => { b.navigator.globalPrivacyControl = true; },
    (b) => { b["ga-disable-" + id] = true; },
    (b) => { b.gtag = () => assert.fail("duplicate tag"); },
  ]) {
    const { browser, scripts, install } = visit("/");
    setup(browser);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
});
