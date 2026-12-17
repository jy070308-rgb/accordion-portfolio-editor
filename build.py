"""Build a portable editor from the templates and a fictional project.

Run with Python 3.9+ from any directory. No dependencies or network calls.
The output is an offline editor. Its Export button produces a separate viewer.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def source(filename):
    return (ROOT / filename).read_text(encoding="utf-8")


def js_literal(value):
    """Do not allow sample copy or nested HTML to close the outer script."""
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return raw.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")


def render(filename, blocks):
    """Replace exact template markers once, never modifying inserted content."""
    text = source(filename)
    for key in blocks:
        if text.count("/*" + key + "*/") != 1:
            raise ValueError(f"Invalid or missing marker {key} in {filename}")
    return re.sub(r"/\*([A-Z_]+)\*/", lambda m: blocks[m[1]], text)


def scripts(*files):
    js = "\n;\n".join(source(file) for file in files)
    if "</script" in js.lower():
        raise ValueError("Inline scripts cannot contain literal closing script tags.")
    return js


def demo():
    sample = json.loads(source("demo.json"))
    if sample["v"] != 1 or len(sample["data"]["cats"]) != 8:
        raise ValueError("Expected v1 with profile, six project groups and index")
    for key, image in sample["art"].items():
        if not re.fullmatch(r"data:image/(?:webp|png|jpeg|svg\+xml|avif);base64,[A-Za-z0-9+/]+=*", image):
            raise ValueError(f"Invalid embedded image {key}")
    return sample


def build():
    # The viewer is embedded as an inert string. Its data is supplied at runtime.
    viewer = render("portfolio.html.in", {
        "PORTFOLIO_CSS": source("portfolio.css"),
        "PORTFOLIO_JS": scripts("folder.js", "reader.js"),
    })
    editor = render("editor.html.in", {
        "STYLES": source("editor.css"),
        "TEMPLATE": js_literal(viewer),
        "HOOK": js_literal(scripts("hook.js")),
        "SCRIPT": scripts("model.js", "ui.js", "preview.js", "save.js"),
        "STATE": js_literal(demo()),
    })
    return editor.encode("utf-8")


if __name__ == "__main__":
    result = build()
    (ROOT / "index.html").write_bytes(result)
    print(f"Built index.html ({len(result):,} bytes)")
