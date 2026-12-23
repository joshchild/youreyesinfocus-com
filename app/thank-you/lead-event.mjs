// Strip the redirect data before Google can read it or observe a history change.
// A refresh or a second React effect then sees an ordinary, unmarked URL.
export function consumeSubmission(browser) {
  const { location, history } = browser;
  const markers = new URLSearchParams(location.search).getAll("submitted");
  if (location.search || location.hash) {
    try {
      history.replaceState(history.state, "", location.pathname);
    } catch {
      return null;
    }
    if (location.search || location.hash) return null;
  }
  return markers.length === 1 && markers[0] === "1";
}
