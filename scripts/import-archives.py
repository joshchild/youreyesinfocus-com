"""Read public WordPress archive metadata and URL inventories without running site code."""

from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from subprocess import check_output
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree
import json
import re

ORIGIN = "https://youreyesinfocus.com/"
ROOT = Path(__file__).resolve().parents[1]


def fetch(route):
    return check_output(
        ["curl", "-fsSL", "--retry", "2", "--max-time", "35", urljoin(ORIGIN, route)]
    )


def sitemap(kind):
    root = ElementTree.fromstring(fetch(f"{kind}-sitemap.xml"))
    return [urlsplit(node.findtext("{*}loc")).path for node in root]


def taxonomy(name, fields):
    return json.loads(fetch(f"wp-json/wp/v2/{name}?per_page=100&_fields={fields}"))


class Archive(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.seo_title = self.description = self.title = self.eyebrow = self.canonical = ""
        self.noindex = False
        self.total = 1
        self.capture = None
        self.capture_tag = ""
        self.article = None
        self.excerpts = {}
        self.featured_path = self.featured_excerpt = ""

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        classes = (attrs.get("class") or "").split()
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href", "")
        if tag == "meta" and attrs.get("name") == "description":
            self.description = attrs.get("content", "")
        if tag == "meta" and attrs.get("name") == "robots":
            self.noindex = "noindex" in attrs.get("content", "")
        if tag == "title" or tag == "h1" or "subheader" in classes:
            self.capture = {"title": "seo_title", "h1": "title"}.get(tag, "eyebrow")
            self.capture_tag = tag
        if tag == "article" and (attrs.get("id") or "").startswith("post-"):
            self.article = ""
        if tag == "a":
            path = urlsplit((attrs.get("href") or "").strip()).path
            if "page-numbers" in classes:
                match = re.fullmatch(re.escape(self.base) + r"page/(\d+)/", path)
                if match:
                    self.total = max(self.total, int(match.group(1)))
            if "entire-meta-link" in classes and self.article is not None:
                self.article = path
            if "full-slide-link" in classes and self.base == "/blog/":
                self.featured_path = path
        if tag == "div" and "excerpt" in classes:
            if self.article:
                self.excerpts[self.article] = ""
                self.capture = "excerpt"
                self.capture_tag = tag
            elif self.featured_path and not self.featured_excerpt:
                self.capture = "featured_excerpt"
                self.capture_tag = tag

    def handle_data(self, data):
        if self.capture == "excerpt":
            self.excerpts[self.article] += data
        elif self.capture:
            setattr(self, self.capture, getattr(self, self.capture) + data)

    def handle_endtag(self, tag):
        if tag == self.capture_tag:
            self.capture = self.capture_tag = None
        if tag == "article":
            self.article = None


def normalize(s):
    return re.sub(r"\s+", " ", s).strip()


def read_archive(base, route=None):
    parser = Archive(base)
    parser.feed(fetch(route or base).decode())
    return parser


def archive_entry(base):
    parser = read_archive(base)
    title = normalize(parser.title) or ("Blog" if base == "/blog/" else "")
    if not title:
        raise ValueError(f"No archive heading: {base}")
    return {
        "path": base,
        "title": title,
        "eyebrow": normalize(parser.eyebrow),
        "seoTitle": normalize(parser.seo_title),
        "description": normalize(parser.description),
        "canonical": parser.canonical,
        "noindex": parser.noindex,
        "pageCount": parser.total,
    }


def write(name, data):
    (ROOT / "data" / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def main():
    with ThreadPoolExecutor(max_workers=7) as pool:
        kinds = ["page", "portfolio", "post", "category"]
        source = dict(zip(kinds, pool.map(sitemap, kinds)))
        authors = taxonomy("users", "name,slug,link")
        tags = taxonomy("tags", "name,slug,link,count")
        other_paths = [urlsplit(author["link"]).path for author in authors]
        other_paths.extend(urlsplit(tag["link"]).path for tag in tags if tag["count"] > 0)
        archive_paths = ["/blog/", *source["category"], *other_paths]
        archives = list(pool.map(archive_entry, archive_paths))
        blog = list(pool.map(
            lambda number: read_archive("/blog/", f"/blog/page/{number}/" if number > 1 else None),
            range(1, archives[0]["pageCount"] + 1),
        ))

    excerpts = {path: normalize(value) for page in blog for path, value in page.excerpts.items()}
    excerpts = {path: text for path, text in excerpts.items() if path in source["post"]}
    print(f"Read {len(excerpts)} excerpts from visible blog cards")
    featured = {"path": blog[0].featured_path, "excerpt": normalize(blog[0].featured_excerpt), "label": "Read More"}
    source["archive"] = [
        route for archive in archives
        for route in [archive["path"], *[f"{archive['path']}page/{number}/" for number in range(2, archive["pageCount"] + 1)]]
    ]
    write("source-routes.json", source)
    write("archives.json", {"archives": archives, "blogFeatured": featured, "blogExcerpts": excerpts})
    print(", ".join(f"{kind}={len(routes)}" for kind, routes in source.items()))


if __name__ == "__main__":
    main()
