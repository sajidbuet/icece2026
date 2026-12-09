"""Build the ICECE 2026 paper archive data.

Reads
  - scripts/papers.yaml                  -> settings (Excel path, whether to publish abstracts)
  - the CMT export (Excel)               -> titles, authors, abstracts (if enabled)
  - the program in 2026/index.html       -> sessions, tracks, days, times, chairs
Writes
  - 2026/papers/papers.json              -> data for papers/index.html and papers/paper.html
  - 2026/index.html                      -> each program paper ID linked to papers/paper?id=NN

Only public fields are copied from the Excel file (no emails, reviewers, conflicts, files);
abstracts only when include_abstracts is true in the settings.
Only accepted papers that are placed in a program session are published.
Safe to run repeatedly.

Usage (from the icece2026 folder):
    python scripts/build_papers.py
    python scripts/build_papers.py --excel "path/to/CMT export.xlsx"
    python scripts/build_papers.py --config "path/to/settings.yaml"
"""
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import openpyxl
import yaml
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent          # icece2026/
SITE = ROOT / "2026"
INDEX = SITE / "index.html"
OUT_JSON = SITE / "papers" / "papers.json"
DEFAULT_CONFIG = ROOT / "scripts" / "papers.yaml"
DEFAULTS = {"excel": "../CMT-Final 283 papers with author list.xlsx", "include_abstracts": False}


def load_config(path: Path) -> dict:
    cfg = dict(DEFAULTS)
    if path.exists():
        cfg.update(yaml.safe_load(path.read_text(encoding="utf-8")) or {})
    elif path != DEFAULT_CONFIG:
        sys.exit(f"Settings file not found: {path}")
    unknown = set(cfg) - set(DEFAULTS)
    if unknown:
        sys.exit(f"Unknown setting(s) in {path.name}: {', '.join(sorted(unknown))}")
    if not isinstance(cfg["include_abstracts"], bool):
        sys.exit(f"include_abstracts in {path.name} must be true or false")
    return cfg

PAPERS_UL = re.compile(r'(<ul class="prog-papers"[^>]*>)(.*?)(</ul>)', re.S)
PAPER_LI = re.compile(r'<li>\s*(?:<a [^>]*>)?\s*(\d+)\s*(?:</a>)?\s*</li>')


# ---------------------------------------------------------------- Excel
def clean(text) -> str:
    return re.sub(r"[ \t]+", " ", str(text or "")).strip()


def clean_abstract(text) -> str:
    text = str(text or "").replace("\r\n", "\n").replace("\r", "\n")
    text = text.replace("\\%", "%")                       # LaTeX-escaped percent
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    return "\n\n".join(p for p in paras if p)


def split_author(part: str) -> tuple[str, str]:
    """'Name (Affiliation)*' -> (name, affiliation).

    The affiliation is the last balanced (...) group, so names such as
    'Defeng (David) Huang' and affiliations such as 'BUET (EEE) (Dhaka)' both work.
    Extra closing brackets at the end ('(RUET)))') are dropped.
    """
    s = clean(part).rstrip("*").strip()
    while s.endswith(")") and s.count(")") > s.count("("):
        s = s[:-1].rstrip()
    if not s.endswith(")"):
        return s, ""
    depth = 0
    for i in range(len(s) - 1, -1, -1):
        depth += {")": 1, "(": -1}.get(s[i], 0)
        if depth == 0:
            name, aff = s[:i], s[i + 1:-1]
            aff = re.sub(r"\(\s+", "(", aff)              # "( Tripura" -> "(Tripura"
            aff = re.sub(r"\s+\)", ")", aff)              # "(AUST) )" -> "(AUST))"
            aff = re.sub(r"(?<=\w)\(", " (", aff)         # "Technology(KUET)" -> "Technology (KUET)"
            return clean(name), clean(aff).rstrip(".").strip()
    return s, ""


def parse_authors(raw: str, pid: str, warnings: list) -> list:
    authors = []
    for part in str(raw or "").split("; "):
        if not part.strip():
            continue
        name, aff = split_author(part)
        if not aff or not name:
            warnings.append(f"paper {pid}: could not split author/affiliation: {part!r}")
        authors.append({"name": name or clean(part), "aff": aff})
    return authors


def read_excel(path: Path, warnings: list, include_abstracts: bool) -> dict:
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb["ICECE2026"]
    rows = ws.iter_rows(values_only=True)
    header = None
    for row in rows:                      # header row is not the first row
        if row and row[0] == "Paper ID":
            header = list(row)
            break
    if header is None:
        sys.exit("Could not find the 'Paper ID' header row in the Excel sheet.")
    wanted = ["Paper ID", "Paper Title", "Authors", "Status"] + (["Abstract"] if include_abstracts else [])
    missing = [name for name in wanted if name not in header]
    if missing:
        sys.exit(f"Column(s) not found in the Excel sheet: {', '.join(missing)}")
    col = {name: header.index(name) for name in wanted}

    papers = {}
    for row in rows:
        if row[col["Paper ID"]] is None:
            continue
        if not str(row[col["Status"]] or "").startswith("Accept"):
            continue
        pid = str(row[col["Paper ID"]]).strip()
        papers[pid] = {
            "id": pid,
            "title": clean(row[col["Paper Title"]]),
            "authors": parse_authors(row[col["Authors"]], pid, warnings),
        }
        if include_abstracts:
            papers[pid]["abstract"] = clean_abstract(row[col["Abstract"]])
    return papers


# ---------------------------------------------------------------- Program
def text(el) -> str:
    return clean(el.get_text(" ", strip=True)) if el else ""


def read_program(html: str) -> tuple[dict, list, list]:
    soup = BeautifulSoup(html, "html.parser")

    tracks = {}
    for b in soup.select("[data-track-filters] .prog-track[data-tn]"):
        tn = b["data-tn"]
        full = b.get("title", "")
        name = full.split(":", 1)[1].strip() if ":" in full else full
        short = clean(b.get_text(" ", strip=True).replace(f"T{tn}", "", 1))
        tracks[tn] = {"name": name, "short": short}

    days, sessions = [], []
    for n, panel in enumerate(soup.select("#program [role='tabpanel']"), start=1):
        tab = soup.find(attrs={"aria-controls": panel["id"]})
        days.append({
            "n": n,
            "date": panel.get("data-date", ""),
            "label": text(tab.select_one(".tab-day")) if tab else f"Day {n}",
            "short": text(tab.select_one(".tab-date")) if tab else "",
            "title": text(panel.select_one(".prog-day-title")),
        })
        for item in panel.select("li.prog-item"):
            classes = item.get("class", [])
            kind = "poster" if "prog-item--poster" in classes else "oral"
            for s in item.select("li.prog-sess"):
                chairs = []
                for span in s.select(".prog-sess__chairs > span"):
                    role = text(span.find("b")).rstrip(":")
                    names = clean(span.get_text(" ", strip=True)[len(span.find("b").get_text()):]) if span.find("b") else text(span)
                    chairs.append({"role": role, "names": names})
                papers_ul = s.select_one("ul.prog-papers")
                ids = PAPER_LI.findall(str(papers_ul)) if papers_ul else []
                sessions.append({
                    "code": text(s.select_one(".prog-sess__code")),
                    "abbr": text(s.select_one(".prog-sess__abbr")),
                    "title": text(s.select_one(".prog-sess__title")),
                    "tn": s.get("data-tn", ""),
                    "tracks": (s.get("data-tracks") or s.get("data-tn", "")).split(),
                    "type": kind,
                    "day": n,
                    "date": panel.get("data-date", ""),
                    "start": item.get("data-start", ""),
                    "end": item.get("data-end", ""),
                    "time": text(item.select_one(".prog-time")),
                    "chairs": chairs,
                    "anchor": s.get("id", ""),
                    "papers": ids,
                })
                room = text(s.select_one(".prog-sess__room"))
                if room:
                    sessions[-1]["room"] = room
    return tracks, days, sessions


# ---------------------------------------------------------------- Front-page links
def link_program(html: str, known: set) -> tuple[str, list, list]:
    linked, unlinked = [], []

    def li(m: re.Match) -> str:
        pid = m.group(1)
        if pid in known:
            linked.append(pid)
            return f'<li><a href="papers/paper?id={pid}">{pid}</a></li>'
        unlinked.append(pid)
        return f"<li>{pid}</li>"

    def ul(m: re.Match) -> str:
        return m.group(1) + PAPER_LI.sub(li, m.group(2)) + m.group(3)

    return PAPERS_UL.sub(ul, html), linked, unlinked


# ---------------------------------------------------------------- Main
def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", type=Path, default=DEFAULT_CONFIG, help="settings file (default: scripts/papers.yaml)")
    ap.add_argument("--excel", type=Path, help="CMT export; overrides 'excel' in the settings file")
    args = ap.parse_args()
    cfg = load_config(args.config)
    excel_path = args.excel or (ROOT / cfg["excel"]).resolve()
    print(f"Abstracts: {'included' if cfg['include_abstracts'] else 'not published'} (include_abstracts in {args.config.name})")

    warnings: list = []
    excel = read_excel(excel_path, warnings, cfg["include_abstracts"])

    with open(INDEX, encoding="utf-8", newline="") as f:   # keep CRLF/LF as-is
        html = f.read()
    tracks, days, sessions = read_program(html)

    # Join program sessions with Excel papers (program order = presentation order).
    papers, missing, seen = [], [], {}
    for s in sessions:
        published = []
        for pid in s["papers"]:
            if pid in seen:
                warnings.append(f"paper {pid} is in both {seen[pid]} and {s['code']} (kept in {seen[pid]})")
                continue
            if pid not in excel:
                missing.append(f"{pid} ({s['code']})")
                continue
            seen[pid] = s["code"]
            published.append(pid)
            papers.append({**excel[pid], "session": s["code"]})
        s["papers"] = published
    unscheduled = sorted(set(excel) - set(seen), key=int)

    data = {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tracks": tracks,
        "days": days,
        "sessions": sessions,
        "papers": papers,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    old = OUT_JSON.read_text(encoding="utf-8") if OUT_JSON.exists() else ""
    body = lambda d: json.dumps({k: v for k, v in d.items() if k != "generated"}, ensure_ascii=False, separators=(",", ":"))
    if not old or body(json.loads(old)) != body(data):
        OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"Wrote {OUT_JSON.relative_to(ROOT)}  ({OUT_JSON.stat().st_size // 1024} KB)")
    else:
        print("papers.json already up to date")

    new_html, linked, _ = link_program(html, set(seen))
    if new_html != html:
        with open(INDEX, "w", encoding="utf-8", newline="") as f:
            f.write(new_html)
        print(f"Updated {INDEX.relative_to(ROOT)} (paper ID links)")
    else:
        print("index.html links already up to date")

    print(f"\nSessions: {len(sessions)} · Papers published: {len(papers)} · Tracks: {len(tracks)} · Days: {len(days)}")
    if missing:
        print(f"WARNING: in program but not an accepted paper in Excel (left unlinked, not published): {', '.join(missing)}")
    if unscheduled:
        print(f"Note: accepted papers not in any session, not published ({len(unscheduled)}): {', '.join(unscheduled)}")
    for w in warnings:
        print(f"WARNING: {w}")


if __name__ == "__main__":
    main()
