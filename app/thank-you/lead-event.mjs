"use client";

import { useEffect } from "react";

// Only the form's success redirect should include ?submitted=1.
export function queueLead(browser) {
  const { location, history } = browser;
  if (new URLSearchParams(location.search).get("submitted") !== "1") return;

  // Consume the marker before dispatch so a refresh or second effect is a no-op.
  history.replaceState(history.state, "", location.pathname);
  browser.dataLayer ??= [];
  browser.dataLayer.push({ event: "generate_lead" });
}

export default function LeadEvent() {
  useEffect(() => queueLead(window), []);
  return null;
}
