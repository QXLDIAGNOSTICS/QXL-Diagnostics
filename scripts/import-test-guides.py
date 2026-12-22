#!/usr/bin/env python3
"""Imports QXL's approved patient test guides (1,000 topics) into src/data/test-guides/.

guides.json  - 118 pages served by src/app/test-guides/[[...path]]
inserts.json - 147 sections shown on existing pages by <TestGuideInsert path="..." />

Usage: python3 -I scripts/import-test-guides.py "add on/QXL 2/01-current-host" <qxl-education/approved.json>
(approved.json comes from the pack's own developer/prepare-next.mjs.)
"""
import html, json, pathlib, re, sys

ORIGIN = "https://qxldiagnostics.com"
ORG = {"@id": f"{ORIGIN}/#organization"}
out = pathlib.Path(__file__).resolve().parent.parent / "src/data/test-guides"


def clean_graph(graph):
    """The site layout owns the organisation node; the pack also names the reviewer as publisher."""
    nodes = [n for n in graph["@graph"] if n.get("@type") != "MedicalOrganization"]
    for n in nodes:
        # Review sign-off is shown only from src/data/review-register.json.
        n.pop("lastReviewed", None)
        n.pop("reviewedBy", None)
        if "publisher" in n:
            n["publisher"] = ORG
    return {"@context": graph["@context"], "@graph": nodes}


def one(pattern, text, what):
    found = re.findall(pattern, text, re.S)
    if len(found) != 1:
        sys.exit(f"expected one {what}, found {len(found)}")
    return found[0]


def clean_html(markup):
    # Replaced by the GuideSearch component.
    markup = markup.replace('<script defer src="/qxl-guides/search.js"></script>', "")
    if re.search(r"<script|<iframe|\son\w+=|javascript:", markup, re.I):
        sys.exit("unexpected active content in guide HTML")
    return markup.replace(' class=""', "")


pack, approved = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
public = pack / "public"
guides = {}
for f in sorted([public / "test-guides.html", *(public / "test-guides").rglob("*.html")]):
    doc = f.read_text("utf-8")
    path = "/" + f.relative_to(public).with_suffix("").as_posix()
    if one(r'<link rel="canonical" href="([^"]+)"', doc, "canonical") != ORIGIN + path:
        sys.exit(f"canonical mismatch: {path}")
    body = one(r'<main class="qxl-guide">(.*)</main>', doc, "main")
    # The site header replaces the pack's own masthead.
    body, n = re.subn(r'^<div class="mast">.*?</nav></div>', "", body, count=1, flags=re.S)
    if n != 1 or body.count("<h1") != 1:
        sys.exit(f"unexpected page structure: {path}")

    body = re.sub(r'<p class="mini">Medically reviewed and approved by .*?</p>', "<!--review-->", body, count=1, flags=re.S)
    guides[path] = {
        "title": html.unescape(one(r"<title>(.*?)</title>", doc, "title")),
        "description": html.unescape(one(r'<meta name="description" content="([^"]*)"', doc, "description")),
        "html": clean_html(body),
        "graph": clean_graph(json.loads(one(r'<script type="application/ld\+json">(.*?)</script>', doc, "JSON-LD"))),
    }

inserts = {
    # The pack's review covers its own section, not the host page (see review-register.json).
    p: {"html": clean_html(v["html"]).replace(">Medically reviewed and approved by ", ">This section was medically reviewed and approved by "), "graph": clean_graph(v["graph"])}
    for p, v in json.loads(approved.read_text("utf-8")).items()
}
out.mkdir(parents=True, exist_ok=True)
for name, data in (("guides", guides), ("inserts", inserts)):
    (out / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    print(name, len(data))
