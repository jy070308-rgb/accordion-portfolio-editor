"""Check that the portable editor is current and all demo references resolve."""

import base64
from pathlib import Path
import sys

sys.dont_write_bytecode = True
import build

root = Path(__file__).resolve().parent
assert (root / "index.html").read_bytes() == build.build(), "Run python3 build.py"
state = build.demo()
data, art = state["data"], state["art"]
projects = [work for page in data["cats"] for work in page["works"]]
ids = {work["id"] for work in projects}
assert len(ids) == len(projects)
assert all(len(item["media"]) == len(item["caps"]) for item in projects)
assert all(card["key"] in ids for card in data["info"]["cards"])
assert all(not row["target"] or row["target"] in ids for row in data["sources"])
refs = [data["info"].get("avatar")]
refs.extend(card["image"] for card in data["info"]["cards"])
refs.extend(pic for page in data["cats"] for pic in page["cover"])
refs.extend(pic for work in projects for pic in work["media"])
for pic in filter(None, refs):
    assert pic in art and "t" + pic in art, pic
for url in art.values():
    assert base64.b64decode(url.split(",", 1)[1], validate=True)
print(f"OK: {len(ids)} projects, {len(art)} embedded image entries.")
