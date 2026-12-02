#!/usr/bin/env python3
"""Import public WordPress pages and portfolio items as static, sanitized content."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import runpy
from subprocess import run
from tempfile import gettempdir
from urllib.parse import quote, unquote, urlsplit
from xml.etree import ElementTree

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://youreyesinfocus.com"
SITEMAPS = ("page", "portfolio", "post", "category")
BLOB = runpy.run_path(str(Path(__file__).with_name("import-posts-html.py")))
MediaStore = BLOB["MediaStore"]
sanitize_fragment = BLOB["sanitize_fragment"]
is_site_upload = BLOB["is_site_upload"]
IMAGE_URL = re.compile(r"url\(\s*['\"]?(https?://[^\s)'\"]+)", re.I)
ICON = re.compile(r"Icon-–-(\d+)\.png")
WORDPRESS_ID = re.compile(r"(?:fws|rps|nectar|vc)-?_[A-Za-z0-9]+")
CASCADE_OFFSET = re.compile(r"translateX\((-?10)%\)\s*translateY\((-?10)%\)")
CASCADE_PLACEMENTS = {
    (("10", "10"), ("-10", "-10")): None,
    (("-10", "10"), ("10", "-10")): "migrated-cascade-mirrored",
}
TRANSCRIPTS = json.loads(Path(__file__).with_name("specialty-lens-transcripts.json").read_text(encoding="utf-8"))

HOME_ASSETS = {
    "Icon-–-20.png": ("service-scleral", 128, 128),
    "Icon-–-14.png": ("service-impression", 128, 128),
    "Icon-–-5.png": ("service-hoa", 128, 128),
    "Icon-–-16.png": ("service-custom-soft", 128, 128),
    "Icon-–-3.png": ("service-double-vision", 128, 128),
    "Icon-–-17.png": ("service-multifocal", 128, 128),
    "p2.jpg": ("approach-decoration", 480, 480),
    "p4.jpg": ("testimonials-decoration", 480, 480),
    "glare-halos-higher-order-aberrations-scleral-lenses.jpg": ("blog-glare-halos", 768, 432),
}

# Descriptions come from visual inspection of the live files and are used where
# the original had an empty, generic, inaccurate, or stock-keyword alt value.
VISUAL_ALT = {
    "glare-halos-higher-order-aberrations-scleral-lenses.jpg": "Headlights and streetlights cast halos on a road at dusk.",
    "hero-1.jpg": "A woman holds a white eye occluder over one eye during an exam.",
    "image-28.png": "Dr. Caitlin Morrison",
    "image-29.png": "Dr. Morrison performing an exam on a patient",
    "image-7.png": "Close-up of a patient’s eyes.",
    "Specialty-lenses-1.png": "What is the process like? A text version follows this graphic.",
    "Specialty-lenses-2.png": "What are your options? A text version follows this graphic.",
    "Specialty-lenses-3.png": "Extras to enhance vision. A text version follows this graphic.",
    "YEIF-Site-images1600x990.jpg": "Two people work on skateboards at a workbench.",
    "YEIF-Site-images900x900-1.jpg": "Close-up of a blue-green iris against a light background.",
    "YEIF-Site-imagesArtboard-10.jpg": "A woman uses a laptop in a warehouse aisle.",
    "YEIF-Site-imagesArtboard-12.jpg": "Close-up of an eye with an illustration of an eye scan over it.",
    "YEIF-Site-imagesArtboard-14.jpg": "Close-up of a blue eye.",
    "YEIF-Site-imagesArtboard-24-1.jpg": "A child rests his head on his arm at a desk.",
    "YEIF-Site-imagesArtboard-26.jpg": "A man in a mustard knit cap smiles outdoors.",
    "YEIF-Site-imagesArtboard-3.jpg": "American football players on the field during a game.",
    "YEIF-Site-imagesArtboard-34.jpg": "Close-up of a baby with blue eyes.",
    "YEIF-Site-imagesArtboard-37-1.jpg": "A parent holds a young child who is being examined by a clinician.",
    "YEIF-Site-imagesArtboard-42.jpg": "A child holds a contact lens on a fingertip beside an open lens case.",
    "YEIF-Site-imagesArtboard-44.jpg": "A basketball player in a blue team jersey.",
    "YEIF-Site-imagesArtboard-45.jpg": "A woman wearing glasses uses a laptop beside a cup of coffee.",
    "YEIFArtboard-100.jpg": "A view down a hallway from the In Focus clinic reception desk.",
    "YEIFArtboard-101.jpg": "Storage cabinets and displays in the In Focus clinic.",
    "YEIFArtboard-102.jpg": "A sink and mirror in a room at the In Focus clinic.",
    "YEIFArtboard-103.jpg": "Exam chairs and diagnostic equipment inside the In Focus clinic.",
    "YEIFArtboard-104-1.jpg": "A shelving display with eye care products and books.",
    "YEIFArtboard-105.jpg": "Close-up of a pink phoropter, an instrument used to test vision.",
    "YEIFArtboard-113.jpg": "Two travelers with rolling luggage walk through an airport.",
    "YEIFArtboard-115.jpg": "Hands typing on a laptop with digital graphics overlaid.",
    "YEIFArtboard-116.jpg": "A person uses a laptop while sitting outdoors.",
    "YEIFArtboard-124.png": "A man wearing headphones looks up from his phone at night.",
    "YEIFArtboard-125.png": "Close-up of a blue eye with a circular diagnostic graphic over it.",
    "YEIFArtboard-126.png": "Hands holding an open contact lens case.",
    "YEIFArtboard-127.png": "A woman in roller skates sits at the edge of a skatepark.",
    "YEIFArtboard-128.png": "A woman holds a contact lens near her face.",
    "YEIFArtboard-130.jpg": "A woman holds a white eye occluder over one eye during an exam.",
    "YEIFArtboard-6.jpg": "A diagnostic screen in front of a patient during an eye exam.",
    "YEIFArtboard-61.jpg": "A clinician adjusts a phoropter in front of a patient.",
    "YEIFArtboard-64.jpg": "A woman smiles while standing outside a storefront.",
    "YEIFArtboard-67.jpg": "A clear contact lens on a fingertip near an eye.",
    "YEIFArtboard-71.jpg": "A diagnostic screen in front of a patient during an eye exam.",
    "YEIFArtboard-79.jpg": "A clinician adjusts a phoropter in front of a patient.",
    "YEIFArtboard-83.jpg": "A person uses a laptop while sitting outdoors.",
    "YEIFArtboard-92.jpg": "The consultation and product display area at the In Focus clinic.",
    "YEIFArtboard-93.jpg": "A white counter and consultation area at the In Focus clinic.",
    "YEIFArtboard-95.jpg": "The In Focus reception area with a white desk and the practice logo.",
    "YEIFArtboard-96.jpg": "Shelves with products and supplies at the In Focus clinic.",
    "YEIFArtboard-97.jpg": "A counter with framed art and supplies in the clinic.",
}


def picture_name(url):
    return Path(unquote(urlsplit(url).path)).name


def normalize_url(url):
    parsed = urlsplit(url.strip())
    return parsed._replace(path=quote(parsed.path, safe="/%:@!$&'()*+,;=-._~")).geturl()


def text_content(element):
    return " ".join(element.get_text().split())


def fetch(cache_file, url):
    if not cache_file.is_file():
        download = cache_file.with_suffix(cache_file.suffix + ".tmp")
        run(["curl", "-fsSL", "--retry", "2", "--max-time", "25", "-o", str(download), url], check=True)
        download.replace(cache_file)
    return cache_file.read_bytes()


def page_sources(cache):
    groups = {}
    for kind in SITEMAPS:
        name = f"{kind}-sitemap.xml"
        document = ElementTree.fromstring(fetch(cache / name, f"{BASE}/{name}"))
        groups[kind] = [loc.text for loc in document.findall("./*/{*}loc") if loc.text]
    return groups


def fetch_page(cache, url):
    slug = urlsplit(url).path.strip("/").replace("/", "__")
    return BeautifulSoup(fetch(cache / f"{slug}.html", url), "lxml")


def source_alt(url, current=""):
    filename = picture_name(url)
    if filename in VISUAL_ALT:
        return VISUAL_ALT[filename]
    if current.strip():
        return current
    if re.fullmatch(r"image(?:-\d+)?(?:-\d+x\d+)?\.png", filename):
        return "Clinical close-up of the patient’s eye."
    return ""


class PageMediaStore(MediaStore):
    """Reuse shared homepage assets and normalize the source's media filenames."""

    def localize(self, source_url):
        if not source_url or not is_site_upload(source_url):
            return None
        source_url = normalize_url(source_url)
        named = HOME_ASSETS.get(picture_name(source_url))
        if named:
            slug, width, height = named
            src = f"/images/{slug}.webp"
            if (self.root / "public" / src.lstrip("/")).is_file():
                return {"src": src, "width": width, "height": height}
        return super().localize(source_url)


def meta(document, key):
    node = document.find("meta", attrs={"property": key}) or document.find("meta", attrs={"name": key})
    return (node.get("content") or "") if node else ""


def row_picture(row):
    for node in row.select(".row-bg.using-image") if row else []:
        urls = IMAGE_URL.findall(node.get("style") or "")
        if urls:
            return urls[0], ""
    if row and (node := row.find("img", src=True)):
        result = (node["src"], node.get("alt") or "")
        node.decompose()
        return result
    return "", ""


def append_element(document, parent, tag, *, attrs=None, text=None):
    new = document.new_tag(tag, attrs=attrs or {})
    if text is not None:
        new.string = text
    parent.append(new)
    return new


def repair_title_links(document, body):
    for card in body.select("article.masonry-blog-item"):
        card["class"] = ["migrated-card"]
        overlay = card.select_one("a.full-post-link")
        title = card.select_one(".title")
        if overlay and overlay.get("href") and title and not title.find("a"):
            link = document.new_tag("a", attrs={k: overlay[k] for k in ("href", "target", "rel") if overlay.get(k)})
            link.extend(list(title.contents))
            title.append(link)
        for invisible in card.select("a.full-post-link, a.entire-meta-link"):
            invisible.decompose()
    for grid in body.select(".posts-container"):
        grid["class"] = ["migrated-cards"]


def repair_faqs(document, body):
    for block in body.select(".toggle"):
        title = block.select_one(".toggle-title")
        if not title:
            continue
        block.name = "details"
        block["class"] = ["migrated-faq"]
        question = document.new_tag("summary")
        question.string = text_content(title)
        title.replace_with(question)


def repair_gallery(document, body):
    for gallery in body.select(".wpb_gallery"):
        images = [image.extract() for image in gallery.select(".cell img")]
        if not images:
            continue
        wrapper = document.new_tag("div", attrs={"class": "migrated-gallery"})
        for image in images:
            append_element(document, wrapper, "figure").append(image)
        gallery.replace_with(wrapper)
    for slide in body.select(".nectar-recent-post-slide"):
        source = slide.select_one("[data-nectar-img-src]")
        if source and source.get("data-nectar-img-src"):
            props = {"src": source["data-nectar-img-src"], "alt": source_alt(source["data-nectar-img-src"])}
            slide.insert(0, document.new_tag("img", attrs=props))
            slide.name = "article"
            slide["class"] = ["migrated-card"]
            if excerpt := slide.select_one(".excerpt"):
                excerpt.name = "p"


def repair_cascading_images(body):
    for group in body.select(".nectar_cascading_images"):
        layers = group.find_all("div", class_="cascading-image", recursive=False)
        images = [layer.select_one(".img-wrap img[src]") for layer in layers]
        if len(images) != 2 or any(image is None for image in images):
            continue
        backdrop, photo = images
        if picture_name(backdrop["src"]) not in {"p2.jpg", "p4.jpg"}:
            continue
        if group.get("data-border-radius") != "10px" or any(
            "padding:8%" not in layer.get("style", "").replace(" ", "")
            or layer.get("data-max-width") != "100%"
            or layer.get("data-max-width-mobile") != "100%"
            for layer in layers
        ):
            continue
        offsets = [CASCADE_OFFSET.search(image.parent.get("style", "")) for image in images]
        if any(offset is None for offset in offsets):
            continue
        placement = tuple(offset.groups() for offset in offsets)
        if placement not in CASCADE_PLACEMENTS:
            continue
        modifier = CASCADE_PLACEMENTS[placement]
        group["class"] = ["migrated-cascade"] + ([modifier] if modifier else [])
        backdrop["class"] = ["migrated-cascade-decoration"]
        photo["class"] = ["migrated-cascade-photo"]
        backdrop.extract()
        photo.extract()
        group.clear()
        group.extend((backdrop, photo))


def add_infographic_transcripts(document, body):
    for image in body.find_all("img", src=True):
        if not (transcript := TRANSCRIPTS.get(picture_name(image["src"]))):
            continue
        details = document.new_tag("details", attrs={"class": "migrated-details"})
        image.insert_after(details)
        append_element(document, details, "summary", text=f"Text version: {transcript['heading']}")
        append_element(document, details, "p", text=transcript["intro"])
        steps = append_element(document, details, "ol")
        for title, *paragraphs in transcript["sections"]:
            step = append_element(document, steps, "li")
            append_element(document, step, "h3", text=title)
            for item in paragraphs:
                if isinstance(item, dict):
                    append_element(document, step, "h4", text=item["heading"])
                elif isinstance(item, list):
                    bullets = append_element(document, step, "ul")
                    for paragraph in item:
                        append_element(document, bullets, "li", text=paragraph)
                else:
                    append_element(document, step, "p", text=item)


def repair_layout(body):
    for as_slide in body.select(".nectar-next-section"):
        as_slide["href"] = "#page-content"
        as_slide["aria-label"] = text_content(as_slide)
        as_slide["class"] = ["migrated-step"]
    for img in body.find_all("img", src=True):
        if "avatar" in img.get("class", []):
            img.decompose()
            continue
        img["alt"] = source_alt(img["src"], img.get("alt") or "")
        img["src"] = normalize_url(img["src"])
        if ICON.fullmatch(picture_name(img["src"])):
            img["class"] = ["migrated-icon"]
    for block in body.select(".open-quote"):
        block.decompose()
    for heading in body.select("h1"):
        heading.name = "h2"
    for link in body.select("a.nectar-button"):
        link["class"] = ["migrated-cta"]
    for tag in body.find_all(["a", "img"]):
        if tag.name == "a" and tag.get("href"):
            tag["href"] = tag["href"].strip()
    for divider in body.select(".row-bg-wrap, .divider-wrap, .nectar-shape-divider-wrap, .column-bg-overlay-wrap, .column-image-bg-wrap"):
        divider.decompose()
    for row in reversed(body.select(".wpb_row.vc_row")):
        if not row.name:
            continue
        parents = [parent for parent in row.parents if parent.name and "wpb_row" in parent.get("class", [])]
        row.name = "div" if parents else "section"
        columns = next((child for child in row.find_all("div", recursive=False)
                        if any(cls.startswith("row_col_wrap_") for cls in child.get("class", []))), None)
        if columns is not None:
            column_nodes = [child for child in columns.find_all("div", recursive=False)
                            if "wpb_column" in child.get("class", [])]
            if len(column_nodes) in {2, 3, 4}:
                columns["class"] = ["migrated-columns"]
                if len(column_nodes) == 2 and "dimages" in row.get("class", []):
                    columns["class"].append("migrated-photo-pair")
                if "vc_row-o-content-middle" in row.get("class", []) and columns.select_one(".migrated-cascade"):
                    columns["class"].append("migrated-columns-centered")
                for column in column_nodes:
                    column["class"] = ["migrated-group"]
        row["class"] = ["migrated-group" if parents else "migrated-section"]
    for node in reversed(body.find_all(["div", "span", "section", "a"])):
        stable_id = node.get("id", "") and not WORDPRESS_ID.fullmatch(node["id"])
        migrated_class = any(value.startswith("migrated-") for value in node.get("class", []))
        if node.name != "a" and not stable_id and not migrated_class and node.name in {"div", "span"}:
            node.unwrap()
        elif node.name == "a" and not stable_id and not text_content(node) and not node.select_one("img"):
            node.decompose()
        elif not stable_id and not text_content(node) and not node.select_one("img, iframe, video, audio, form, hr"):
            node.decompose()
        elif not stable_id and node.has_attr("id"):
            del node["id"]


def prepare_page(document, canonical):
    body = document.select_one(".main-content")
    if not body:
        raise ValueError(f"Article body missing for {canonical}")
    title = body.find("h1")
    eyebrow = None
    if urlsplit(canonical).path == "/specialty-lenses-what-to-expect/":
        eyebrow, title = body.find_all("h2", limit=2)
    row = title.find_parent("div", class_="top-level") if title else None
    if row and eyebrow is None:
        eyebrow = next((candidate for candidate in row.select("h4, h5, p")
                        if candidate.find_next("h1") is title
                        and (candidate.name != "p" or candidate.find("strong", recursive=False))), None)
    hero = row_picture(row)
    heading = text_content(title) if title else ""
    eyebrow_text = text_content(eyebrow) if eyebrow else ""
    for node in (title, eyebrow):
        if node:
            node.decompose()
    if row:
        row.extract()
    for fragment in (body, row):
        if fragment is None:
            continue
        repair_title_links(document, fragment)
        repair_faqs(document, fragment)
        repair_gallery(document, fragment)
        repair_cascading_images(fragment)
        repair_layout(fragment)
        add_infographic_transcripts(document, fragment)
    return heading, eyebrow_text, hero, row, body


def import_page(document, url, kind, known_paths, media):
    canonical = document.find("link", rel="canonical")["href"]
    if canonical != url:
        raise ValueError(f"Unexpected canonical for {url}: {canonical}")
    heading, eyebrow, (hero_url, hero_alt), hero, body = prepare_page(document, canonical)
    seo_title = text_content(document.title)
    hero_html = sanitize_fragment(hero, canonical, known_paths=known_paths, media_store=media) if hero else ""
    body_html = sanitize_fragment(body, canonical, known_paths=known_paths, media_store=media)
    hero_is_empty = not BeautifulSoup(hero_html, "lxml").get_text(strip=True)
    if hero_is_empty:
        hero_html = ""
    image = None
    if hero_url and (file := media.localize(hero_url)):
        image = {**file, "alt": source_alt(hero_url, hero_alt)}
    document_meta = {key: meta(document, key) for key in (
        "robots", "og:title", "og:description", "og:type", "og:image", "og:image:alt", "og:updated_time",
        "article:published_time", "article:modified_time", "twitter:card", "twitter:title", "twitter:description", "twitter:image",
    )}
    embeds = [{"type": "video", "src": frame["src"], "title": frame["title"]}
              for frame in BeautifulSoup(body_html + hero_html, "lxml").select("iframe[src][title]")]
    return {
        "path": urlsplit(canonical).path,
        "canonical": canonical,
        "title": heading or seo_title.removesuffix(" - In Focus"),
        "eyebrow": eyebrow,
        "seoTitle": seo_title,
        "description": meta(document, "description"),
        "type": kind,
        "image": image,
        "heroHtml": hero_html,
        "bodyHtml": body_html,
        "embeds": embeds,
        "meta": {key: value for key, value in document_meta.items() if value},
        "noindex": "noindex" in {directive.strip().lower() for directive in document_meta["robots"].split(",")},
        "isPlaceholder": not (body_html or hero_html or heading),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-directory", type=Path, default=Path(gettempdir()) / "in-focus-migration-pages")
    args = parser.parse_args()
    cache = args.cache_directory
    cache.mkdir(parents=True, exist_ok=True)
    sources = page_sources(cache)
    known = {urlsplit(url).path for group in sources.values() for url in group}
    known.add("/author/eyecandi/")
    records = [(url, kind) for kind in ("page", "portfolio") for url in sources[kind]
               if urlsplit(url).path not in {"/", "/blog/"}]
    with ThreadPoolExecutor(max_workers=6) as workers:
        documents = list(workers.map(lambda record: fetch_page(cache, record[0]), records))
    media = PageMediaStore(ROOT, "pages", cache / "media", max_width=1440)
    urls = set()
    for document in documents:
        body = document.select_one(".main-content")
        for element in body.select("img[src], [data-nectar-img-src], .row-bg.using-image, a[href]"):
            for attribute in ("src", "data-nectar-img-src", "href"):
                if url := element.get(attribute):
                    urls.add(normalize_url(url))
            urls.update(normalize_url(value) for value in IMAGE_URL.findall(element.get("style") or ""))
    media.preload(urls)
    pages = [import_page(document, url, kind, known, media)
             for document, (url, kind) in zip(documents, records)]
    pages.sort(key=lambda record: record["path"])
    file = ROOT / "data" / "pages.json"
    file.write_text(json.dumps(pages, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for url, reason in media.failures.items():
        print(f"Media fallback for {url}: {reason}")
    print(f"Imported {len(pages)} pages to {file.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
