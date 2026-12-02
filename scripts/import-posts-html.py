"""Sanitize public WordPress content and localize approved public media."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
import shutil
import subprocess
import unicodedata
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup, Comment
from PIL import Image, ImageOps

SITE_HOSTS = {"youreyesinfocus.com", "www.youreyesinfocus.com"}
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp", ".tif", ".tiff"}
OTHER_MEDIA = {".pdf", ".mp3", ".mp4", ".wav", ".webm", ".ogg", ".m4a"}
CONTENT_TAGS = {
    "a", "abbr", "address", "article", "aside", "b", "blockquote", "br", "caption", "cite",
    "code", "col", "colgroup", "dd", "del", "details", "dfn", "div", "dl", "dt", "em",
    "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "ins",
    "kbd", "li", "mark", "ol", "p", "picture", "pre", "q", "s", "samp", "section", "small",
    "span", "strong", "sub", "summary", "sup", "table", "tbody", "td", "th", "thead",
    "tfoot", "time", "tr", "u", "ul", "var", "wbr", "audio", "video", "source", "track",
    "iframe", "form", "fieldset", "legend", "label", "input", "button", "select", "option",
    "optgroup", "textarea",
}
DROP_CONTENT = {
    "applet", "base", "canvas", "embed", "head", "link", "math", "meta", "noscript", "object",
    "script", "style", "svg", "template",
}
FORM_TAGS = {"form", "fieldset", "legend", "label", "input", "button", "select", "option", "optgroup", "textarea"}
SAFE_STYLE = {
    "text-align": r"left|center|right|start|end|justify",
    "text-decoration": r"none|underline|line-through",
    "font-weight": r"normal|bold|[1-9]00",
    "font-style": r"normal|italic|oblique",
    "vertical-align": r"top|middle|bottom|baseline",
    "list-style-type": r"disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman",
}
RESPONSIVE_CLASSES = re.compile(r"(?:align(?:center|left|right|none|wide|full)|wp-caption(?:-text)?|wp-block-(?:image|gallery|table|quote|embed|video)|gallery(?:-item|-caption)?|size-(?:large|full|medium|thumbnail)|migrated-(?:section|columns(?:-centered)?|cascade(?:-decoration|-photo|-mirrored)?|gallery|cards|card|faq|form|media|contact|split|step|grid|note|details|group|embed|icon|cta|photo-pair))")
TOKEN = re.compile(r"[A-Za-z_0-9][A-Za-z_0-9.:-]{0,160}")
QUANTITY = re.compile(r"[0-9]{1,5}")
NO_CONTROL = re.compile(r"[\x00-\x20\x7f\\]")
IMAGE_LIMIT = 36 * 1024 * 1024
MEDIA_LIMIT = 90 * 1024 * 1024
LARGE_VIDEO_LIMIT = 350 * 1024 * 1024


def normalized_path(path):
    """Return a consistent lookup key for a source URL path."""
    return unquote(path).rstrip("/") or "/"


def is_site_upload(url):
    parsed = urlsplit(url)
    return parsed.hostname in SITE_HOSTS and parsed.path.startswith("/wp-content/uploads/")


def safe_url(value, page_url, *, link=False):
    if not isinstance(value, str):
        return None
    value = value.strip()
    if not value or NO_CONTROL.search(value):
        return None
    if value.startswith("#"):
        return value if link else None
    try:
        parsed = urlsplit(urljoin(page_url, value))
        _ = parsed.port
    except ValueError:
        return None
    if parsed.scheme in {"http", "https"} and parsed.hostname and not parsed.username and not parsed.password:
        return parsed.geturl()
    if link and parsed.scheme in {"mailto", "tel", "sms"} and parsed.path:
        return parsed.geturl()
    return None


def page_destination(url, known_paths):
    parsed = urlsplit(url)
    key = normalized_path(parsed.path)
    if parsed.hostname in SITE_HOSTS and key in known_paths:
        return urlunsplit(("", "", known_paths[key], parsed.query, parsed.fragment))
    return url


def is_approved_embed(url, approved):
    parsed = urlsplit(url)
    if parsed.scheme != "https" or not parsed.hostname:
        return False
    if (
        parsed.hostname in {"www.youtube.com", "www.youtube-nocookie.com"}
        and re.fullmatch(r"/embed/(?:[A-Za-z0-9_-]{11}|videoseries|live_stream)/?", parsed.path)
    ) or (
        parsed.hostname == "player.vimeo.com" and re.fullmatch(r"/video/[0-9]+/?", parsed.path)
    ):
        return True
    return any(url == entry or (entry.endswith("/") and url.startswith(entry)) for entry in approved)


def safe_style(value):
    declarations = []
    for chunk in (value or "").split(";"):
        key, _, part = chunk.casefold().partition(":")
        key, part = key.strip(), part.strip()
        if key in SAFE_STYLE and re.fullmatch(SAFE_STYLE[key], part):
            declarations.append(f"{key}: {part}")
    return "; ".join(declarations)


def filtered_attributes(node, base_url, known, media_store, approved_embeds, approved_forms):
    source = node.attrs
    output = {}
    tag = node.name

    for key in ("id", "lang", "aria-describedby", "aria-labelledby"):
        value = source.get(key)
        if isinstance(value, str) and all(TOKEN.fullmatch(part) for part in value.split()) and value.strip():
            output[key] = value
    if source.get("dir") in {"ltr", "rtl", "auto"}:
        output["dir"] = source["dir"]
    for key in ("title", "aria-label"):
        if key in source:
            output[key] = str(source[key])
    classes = [value for value in source.get("class", []) if RESPONSIVE_CLASSES.fullmatch(value)]
    if classes:
        output["class"] = classes
    style = safe_style(source.get("style"))
    if style:
        output["style"] = style

    if tag in {"a", "img", "iframe", "video", "audio", "source", "track"}:
        url_key = "href" if tag == "a" else "src"
        url = safe_url(source.get(url_key), base_url, link=tag == "a")
        if tag == "iframe":
            if not url or not is_approved_embed(url, approved_embeds):
                return None
            output.update(
                src=url, title=output.get("title") or "Embedded video",
                loading="lazy", referrerpolicy="strict-origin-when-cross-origin",
                sandbox="allow-scripts allow-same-origin allow-presentation",
                allow="fullscreen; picture-in-picture; encrypted-media",
                allowfullscreen="",
            )
        if tag == "img":
            if not url:
                return None
            output.update(alt=str(source.get("alt") or ""), loading="lazy", decoding="async")
        if url and tag != "iframe":
            local = media_store.localize(url) if media_store and is_site_upload(url) else None
            output[url_key] = local["src"] if local else page_destination(url, known)
            if local and tag == "img":
                output.update({key: str(local[key]) for key in ("width", "height") if local.get(key)})
        if tag == "a" and url and source.get("target") == "_blank":
            output.update(target="_blank", rel="noopener noreferrer")
        if tag in {"video", "audio"}:
            output.update(controls="", preload="none")
            poster = safe_url(source.get("poster"), base_url)
            if poster and tag == "video":
                local_poster = media_store.localize(poster) if media_store and is_site_upload(poster) else None
                output["poster"] = local_poster["src"] if local_poster else poster
        if tag in {"source", "track"}:
            for key in ("type", "kind", "srclang", "label", "media"):
                if key in source:
                    output[key] = str(source[key])

    if tag in {"td", "th", "col", "colgroup", "ol", "li", "img", "video", "iframe"}:
        for key in ("rowspan", "colspan", "span", "start", "value", "width", "height"):
            value = source.get(key)
            if key not in output and isinstance(value, str) and QUANTITY.fullmatch(value):
                output[key] = value
        if source.get("scope") in {"row", "col", "rowgroup", "colgroup"} and tag == "th":
            output["scope"] = source["scope"]
    if tag == "time" and isinstance(source.get("datetime"), str):
        output["datetime"] = source["datetime"]
    if tag == "form":
        action = safe_url(source.get("action"), base_url)
        if action not in approved_forms:
            return None
        output["action"] = action
        output["method"] = "post" if str(source.get("method")).lower() == "post" else "get"
    if tag in FORM_TAGS - {"form"}:
        for key in ("name", "value", "placeholder", "for", "autocomplete", "label"):
            if key in source:
                output[key] = str(source[key])
        for key in ("checked", "disabled", "multiple", "required", "selected"):
            if key in source:
                output[key] = ""
        if tag == "input":
            kind = source.get("type", "text")
            output["type"] = kind if kind in {"text", "tel", "email", "number", "date", "time", "search", "radio", "checkbox", "hidden", "submit", "url", "file"} else "text"
        if tag == "button":
            output["type"] = "submit" if source.get("type") == "submit" else "button"

    return output


def sanitize_fragment(markup, page_url, *, known_paths=(), media_store=None, approved_embeds=(), approved_forms=()):
    """Return the safe inner HTML from an article fragment or BeautifulSoup element."""
    source = markup if isinstance(markup, str) else markup.decode_contents()
    document = BeautifulSoup(source, "html5lib")
    known = {normalized_path(path): path for path in known_paths}
    carousel = None
    carousel_slide_ids = set()
    if normalized_path(urlsplit(page_url).path) == "/post/devices-to-help-you-insert-scleral-lenses":
        original = document.body.select_one(".nectar-flickity.nectar-carousel")
        if original is not None:
            slider = original.select_one(".flickity-viewport > .flickity-slider")
            slides = slider.find_all("div", class_="cell", recursive=False) if slider is not None else []
            if slides and all(slide.find("img") is not None for slide in slides):
                carousel = original
                carousel_slide_ids.update(map(id, slides))
                viewport = slider.parent
                slider.unwrap()
                viewport.unwrap()

    for comment in document.find_all(string=lambda item: isinstance(item, Comment)):
        comment.extract()
    for node in list(document.body.find_all(True)):
        tag = node.name
        if not tag:
            continue
        if tag in DROP_CONTENT:
            node.decompose()
            continue
        if tag not in CONTENT_TAGS:
            node.unwrap()
            continue
        if tag in FORM_TAGS and tag != "form" and not node.find_parent("form"):
            node.unwrap() if tag not in {"input"} else node.decompose()
            continue
        attributes = filtered_attributes(node, page_url, known, media_store, approved_embeds, approved_forms)
        if attributes is not None:
            if node is carousel:
                attributes.update({
                    "class": "migrated-image-carousel",
                    "role": "region",
                    "aria-label": "Device photos",
                    "tabindex": "0",
                })
            elif id(node) in carousel_slide_ids:
                attributes["class"] = "migrated-image-carousel-slide"
            node.attrs = attributes
        elif tag == "form":
            node.unwrap()
        else:
            node.decompose()
    return document.body.decode_contents(formatter="minimal").strip()


class MediaStore:
    """Download original site uploads as validated local images and document assets."""

    def __init__(self, root, namespace, cache_dir, max_width=1440):
        if not re.fullmatch(r"[a-z0-9-]+", namespace):
            raise ValueError("Use a simple media namespace")
        self.root = Path(root)
        self.namespace = namespace
        self.cache = Path(cache_dir)
        self.max_width = max_width
        self.cache.mkdir(parents=True, exist_ok=True)
        self.results = {}
        self.failures = {}

    def preload(self, source_urls, workers=8):
        approved = sorted(set(url for url in source_urls if url and is_site_upload(url)))
        with ThreadPoolExecutor(max_workers=workers) as executor:
            list(executor.map(self.localize, approved))

    def localize(self, source_url):
        if not source_url or not is_site_upload(source_url):
            return None
        clean = urlunsplit(urlsplit(source_url)._replace(fragment=""))
        if clean not in self.results:
            try:
                self.results[clean] = self._download(clean)
            except (OSError, ValueError, Image.DecompressionBombError) as error:
                self.failures[clean] = str(error)
                self.results[clean] = None
        return self.results[clean]

    def _download(self, url):
        basename = Path(unquote(urlsplit(url).path)).name
        suffix = Path(basename).suffix.lower()
        if suffix not in IMAGE_EXTENSIONS | OTHER_MEDIA:
            raise ValueError("Unsupported media extension")
        safe_name = unicodedata.normalize("NFKD", Path(basename).stem).encode("ascii", "ignore").decode().lower()
        safe_name = (re.sub(r"[^a-z0-9]+", "-", safe_name).strip("-") or "media")[:78]
        identity = sha256(url.encode()).hexdigest()[:10]
        cache_file = self.cache / (identity + suffix)
        if not cache_file.exists():
            self._fetch_original(url, suffix, cache_file)
        payload = cache_file.read_bytes()
        name = f"{safe_name}-{identity}"
        if suffix not in IMAGE_EXTENSIONS:
            if not self._vetted_document(suffix, payload):
                raise ValueError("File signature does not match the expected media type")
            relative = f"/media/{self.namespace}/{name}{suffix}"
            output = self.root / "public" / relative.lstrip("/")
            output.parent.mkdir(parents=True, exist_ok=True)
            if not output.exists() or output.stat().st_size != len(payload):
                output.write_bytes(payload)
            return {"src": relative}

        with Image.open(BytesIO(payload)) as source:
            source.load()
            image = ImageOps.exif_transpose(source)
            relative = f"/images/migrated/{self.namespace}/{name}.webp"
            output = self.root / "public" / relative.lstrip("/")
            output.parent.mkdir(parents=True, exist_ok=True)
            if getattr(source, "is_animated", False):
                relative = f"/images/migrated/{self.namespace}/{name}{suffix}"
                output = self.root / "public" / relative.lstrip("/")
                output.write_bytes(payload)
            else:
                if image.mode not in {"RGB", "RGBA"}:
                    image = image.convert("RGBA" if "transparency" in image.info else "RGB")
                image.thumbnail((self.max_width, self.max_width), Image.Resampling.LANCZOS)
                if not output.exists():
                    image.save(output, "WEBP", quality=83, method=5)
        return {"src": relative, "alt": "", "width": image.width, "height": image.height}

    def _fetch_original(self, url, suffix, cache_file):
        request = Request(url, headers={"User-Agent": "In Focus local migration / 1.0"})
        limit = IMAGE_LIMIT if suffix in IMAGE_EXTENSIONS else MEDIA_LIMIT
        uncompressed = cache_file.with_suffix(".source.mp4")
        if suffix == ".mp4" and uncompressed.is_file():
            self._encode_video(uncompressed, cache_file)
            return
        for attempt in range(2):
            try:
                with urlopen(request, timeout=35) as response:
                    if not is_site_upload(response.geturl()):
                        raise ValueError("Media redirect left the approved site uploads")
                    size = int(response.headers.get("Content-Length", 0))
                    if suffix == ".mp4" and MEDIA_LIMIT < size <= LARGE_VIDEO_LIMIT:
                        with uncompressed.open("wb") as output:
                            shutil.copyfileobj(response, output)
                        if uncompressed.stat().st_size != size:
                            uncompressed.unlink(missing_ok=True)
                            raise OSError("Incomplete video download")
                        self._encode_video(uncompressed, cache_file)
                        return
                    payload = response.read(limit + 1)
                break
            except OSError:
                if attempt == 1:
                    raise
        if len(payload) > limit:
            raise ValueError("Original media exceeds download limit")
        cache_file.write_bytes(payload)

    @staticmethod
    def _encode_video(source, destination):
        try:
            import imageio_ffmpeg
        except ImportError as exc:
            raise ValueError("Install imageio-ffmpeg to compress large MP4 files") from exc
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        probe = subprocess.run([ffmpeg, "-hide_banner", "-i", str(source)], capture_output=True, text=True)
        time = re.search(r"Duration: (\d+):(\d+):(\d+(?:\.\d+)?)", probe.stderr)
        if not time:
            raise ValueError("Unable to open the large MP4")
        hours, minutes, seconds = map(float, time.groups())
        duration = hours * 3600 + minutes * 60 + seconds
        if not duration:
            raise ValueError("The large MP4 has no duration")
        audio_rate = 56 if duration >= 1200 else 96
        target_size = 90 if duration >= 1200 else 24
        target = int(target_size * 1024 * 1024 * 8 / 1000 / duration)
        video_rate = min(1800, max(145, target - audio_rate))
        frame = 640 if video_rate < 500 else 960
        output = destination.with_suffix(".encoding.mp4")
        process = subprocess.run([
            ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
            "-map", "0:v:0", "-map", "0:a:0?",
            "-vf", f"scale='min({frame},iw)':'min({frame},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-c:v", "libx264", "-preset", "veryfast", "-b:v", f"{video_rate}k",
            "-maxrate", f"{video_rate}k", "-bufsize", f"{video_rate * 2}k", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-ac", "1" if duration >= 1200 else "2", "-b:a", f"{audio_rate}k",
            "-movflags", "+faststart", str(output),
        ], capture_output=True, text=True)
        if process.returncode:
            output.unlink(missing_ok=True)
            raise ValueError("Unable to compress the large MP4: " + process.stderr.strip())
        output.replace(destination)
        source.unlink(missing_ok=True)

    @staticmethod
    def _vetted_document(extension, content):
        if extension == ".pdf":
            return content.startswith(b"%PDF-")
        if extension in {".mp4", ".m4a"}:
            return content[4:8] == b"ftyp"
        if extension == ".webm":
            return content.startswith(b"\x1a\x45\xdf\xa3")
        if extension == ".ogg":
            return content.startswith(b"OggS")
        if extension == ".wav":
            return content.startswith(b"RIFF") and content[8:12] == b"WAVE"
        if extension == ".mp3":
            return content.startswith(b"ID3") or (len(content) > 2 and content[0] == 255 and content[1] & 224 == 224)
        return False
