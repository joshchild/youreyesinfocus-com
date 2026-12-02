"""Import the public post sitemap and visible article content into data/posts.json."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
from pathlib import Path
import re
from runpy import run_path
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".local-tools" / "import-posts"
ORIGIN = "https://youreyesinfocus.com"
PAGE_CACHE = CACHE / "pages"
USER_AGENT = "In Focus local migration / 1.0"

helpers = run_path(str(ROOT / "scripts" / "import-posts-html.py"))
MediaStore = helpers["MediaStore"]
is_site_upload = helpers["is_site_upload"]
safe_url = helpers["safe_url"]
sanitize_fragment = helpers["sanitize_fragment"]


def fetch(url, destination, cached=False):
    if cached and destination.is_file():
        return {}
    request = Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(2):
        try:
            with urlopen(request, timeout=30) as response:
                data = response.read(12 * 1024 * 1024 + 1)
                headers = response.headers
            break
        except OSError:
            if attempt == 1:
                raise
    if len(data) > 12 * 1024 * 1024:
        raise ValueError(f"Unexpectedly large source response at {url}")
    destination.write_bytes(data)
    return headers


def fetch_sitemap(filename, cache_name, cached):
    location = CACHE / cache_name
    fetch(f"{ORIGIN}/{filename}", location, cached)
    return [
        element.find("{*}loc").text
        for element in ET.parse(location).getroot().findall("{*}url")
    ]


def fetch_rest(endpoint, fields, cached, cache_name=None):
    page = 1
    rows = []
    while True:
        page_name = f"{cache_name or endpoint}-{page}.json"
        destination = CACHE / page_name
        params = urlencode({"per_page": 100, "page": page, "_fields": ",".join(fields)})
        if cache_name and page == 1 and cached and (CACHE / f"{cache_name}.json").is_file():
            destination = CACHE / f"{cache_name}.json"
        headers = fetch(f"{ORIGIN}/wp-json/wp/v2/{endpoint}?{params}", destination, cached)
        rows.extend(json.loads(destination.read_text()))
        has_next = page < int(headers["X-WP-TotalPages"]) if "X-WP-TotalPages" in headers else (
            CACHE / f"{cache_name or endpoint}-{page + 1}.json"
        ).is_file()
        if not has_next:
            return rows
        page += 1


def text_content(node):
    if node is None:
        return ""
    return re.sub(r"\s+", " ", node.get_text()).strip()


def plain_text(fragment):
    return BeautifulSoup(fragment, "lxml").get_text(" ", strip=True)


def meta(page, key):
    node = page.find("meta", attrs={"property": key}) or page.find("meta", attrs={"name": key})
    return node.get("content", "").strip() if node else ""


def term(source, relative_to_site=True):
    return {
        "name": plain_text(source["name"]),
        "slug": source["slug"],
        "path": urlsplit(source["link"]).path if relative_to_site else source["link"],
    }


def article_source(post, page_path):
    page = BeautifulSoup(page_path.read_bytes(), "lxml")
    canonical = page.find("link", rel="canonical")["href"]
    if canonical != post["link"]:
        raise ValueError(f"Canonical mismatch for {post['slug']}: {canonical} != {post['link']}")
    headline = page.select_one("h1.entry-title, .heading-title h1")
    article = page.select_one(f"article#post-{post['id']}")
    if article is None:
        raise ValueError(f"Missing live article for {canonical}")
    body = article.select_one(".content-inner")
    if body is None:
        raise ValueError(f"Missing live article body for {canonical}")
    publication = article.select_one(".link-inner .full-post-link")
    publication_heading = article.select_one(".link-inner .title")
    publication_label = article.select_one(".link-inner .destination")
    if publication is not None:
        publication = {
            "heading": text_content(publication_heading),
            "label": text_content(publication_label),
            "href": safe_url(publication.get("href"), canonical, link=True),
        }

    featured = page.select_one(".post-featured-img img, .featured-media-under-header__featured-media img")
    featured_src = safe_url(featured.get("src"), canonical) if featured else None
    featured_alt = featured.get("alt", "") if featured else ""
    image_fallback = None
    if featured_src:
        image_fallback = {
            "src": featured_src,
            "alt": featured_alt,
            "width": int(featured.get("width") or 0) or None,
            "height": int(featured.get("height") or 0) or None,
        }

    media_urls = [featured_src]
    for element in body.select("img[src], img[data-src], video[src], video[poster], audio[src], source[src], track[src], a[href]"):
        if element.name == "img" and element.get("data-src") and not safe_url(element.get("src"), canonical):
            element["src"] = element["data-src"]
        for key in ("src", "poster", "href"):
            value = safe_url(element.get(key), canonical, link=key == "href")
            if value and is_site_upload(value):
                media_urls.append(value)

    return {
        "body": body,
        "canonical": canonical,
        "title": text_content(headline) or plain_text(post["title"]["rendered"]),
        "seoTitle": text_content(page.title),
        "description": meta(page, "description"),
        "publishedAt": meta(page, "article:published_time"),
        "modifiedAt": meta(page, "article:modified_time"),
        "noindex": bool(re.search(r"(?:^|[ ,])noindex(?:[ ,]|$)", meta(page, "robots"), re.I)),
        "featured": image_fallback,
        "mediaUrls": media_urls,
        "externalPublication": publication,
    }


def article_record(post, source, authors, categories, tags, known_paths, media_store):
    published = datetime.fromisoformat(post["date"])
    featured = source["featured"]
    if featured and media_store:
        local = media_store.localize(featured["src"])
        if local:
            featured = {**local, "alt": featured["alt"]}
    rendered_body = sanitize_fragment(
        source["body"], source["canonical"], known_paths=known_paths, media_store=media_store
    )
    publication = source["externalPublication"]
    if not rendered_body and not publication:
        raise ValueError(f"No article body or publication link for {source['canonical']}")
    return {
        "slug": post["slug"],
        "path": urlsplit(post["link"]).path,
        "canonical": source["canonical"],
        "title": source["title"],
        "seoTitle": source["seoTitle"],
        "description": source["description"],
        "publishedAt": source["publishedAt"] or post["date_gmt"] + "Z",
        "modifiedAt": source["modifiedAt"] or post["modified_gmt"] + "Z",
        "dateLabel": f"{published:%B} {published.day}, {published.year}",
        "author": term(authors[post["author"]]),
        "categories": [term(categories[item]) for item in post["categories"]],
        "tags": [term(tags[item]) for item in post.get("tags", [])],
        "excerpt": plain_text(post["excerpt"]["rendered"]),
        "bodyHtml": rendered_body,
        "featuredImage": featured,
        "externalPublication": publication,
        "noindex": source["noindex"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cached", action="store_true", help="Reuse snapshots in the ignored local cache.")
    parser.add_argument("--skip-media", action="store_true", help="Leave the public source media URLs in JSON.")
    args = parser.parse_args()
    PAGE_CACHE.mkdir(parents=True, exist_ok=True)

    rest_fields = ("id", "slug", "link", "date", "date_gmt", "modified", "modified_gmt", "title", "content", "author", "categories", "tags", "excerpt", "featured_media")
    with ThreadPoolExecutor(max_workers=7) as pool:
        posts_job = pool.submit(fetch_rest, "posts", rest_fields, args.cached)
        categories_job = pool.submit(fetch_rest, "categories", ("id", "slug", "link", "name"), args.cached, "categories")
        authors_job = pool.submit(fetch_rest, "users", ("id", "slug", "link", "name"), args.cached, "users")
        tags_job = pool.submit(fetch_rest, "tags", ("id", "slug", "link", "name"), args.cached)
        posts_sitemap = pool.submit(fetch_sitemap, "post-sitemap.xml", "sitemap.xml", args.cached)
        pages_sitemap = pool.submit(fetch_sitemap, "page-sitemap.xml", "pages.xml", args.cached)
        portfolio_sitemap = pool.submit(fetch_sitemap, "portfolio-sitemap.xml", "portfolio.xml", args.cached)
        posts = posts_job.result()
        indexed_posts = posts_sitemap.result()
        categories = {item["id"]: item for item in categories_job.result()}
        authors = {item["id"]: item for item in authors_job.result()}
        tags = {item["id"]: item for item in tags_job.result()}
        known_pages = [*pages_sitemap.result(), *portfolio_sitemap.result()]
    published_urls = set(post["link"] for post in posts)
    if len(posts) != len(published_urls) or published_urls != set(indexed_posts):
        raise ValueError("The WordPress REST and sitemap post inventories differ.")
    paths = {
        urlsplit(url).path for url in [
            *published_urls, *known_pages, *(term["link"] for term in [*categories.values(), *tags.values(), *authors.values()])
        ]
    }
    print(f"{len(posts)} post routes agree between public REST and sitemap", flush=True)

    def extract(post):
        location = PAGE_CACHE / (post["slug"] + ".html")
        fetch(post["link"], location, args.cached)
        return article_source(post, location)

    with ThreadPoolExecutor(max_workers=6) as pool:
        sources = list(pool.map(extract, posts))
    print(f"Validated canonical visible HTML for {len(sources)} posts", flush=True)

    media_store = None
    if not args.skip_media:
        media_store = MediaStore(ROOT, "posts", CACHE / "media")
        media_store.preload((url for source in sources for url in source["mediaUrls"]))
        if media_store.failures:
            for url, error in media_store.failures.items():
                print(f"Media kept at source URL: {url} ({error})")
        print(f"Localized {sum(bool(item) for item in media_store.results.values())} of {len(media_store.results)} distinct post assets", flush=True)

    records = [
        article_record(post, source, authors, categories, tags, paths, media_store)
        for post, source in zip(posts, sources)
    ]
    output = ROOT / "data" / "posts.json"
    temporary = output.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    temporary.replace(output)
    print("Wrote", len(records), "post records including", sum(bool(record["externalPublication"]) for record in records), "external publication entries")


if __name__ == "__main__":
    main()
