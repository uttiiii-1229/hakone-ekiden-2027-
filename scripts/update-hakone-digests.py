"""Update official Hakone watch-page links and thumbnail metadata."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ORIGIN = "https://www.ntv.co.jp"
ENDPOINT = ORIGIN + "/externalapi/cxense/document/search/"
# Public search configuration used by the official Hakone archive.
SEARCH_ID = "1941d447875e1651cc7f64cd80ee7cd4b7b0a1bb"
FIELDS = [
    "url", "title", "ntv-hakone-thumbnail", "ntv-hakone-pagetype",
    "ntv-hakone-category", "ntv-hakone-section", "ntv-hakone-video-length",
    "ntv-articledate",
]
PREFIX = "window.hakoneDigestVideos = "
OUTPUT = Path(__file__).resolve().parents[1] / "hakone2027-site 3/hakone-history-digest-db.js"
MOVIE = re.compile(re.escape(ORIGIN) + r"(/hakone/movies/[a-z0-9]+\.html)")
THUMBNAIL = re.compile(r"/hakone/data_cms/images/movies/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)")
TITLE = re.compile(r"^(?:区間ダイジェスト\s*[(（]\s*(\d{1,2})区\s*[)）]|[【〖]\s*(\d{1,2})区まとめ\s*[】〗])")


def candidate(record, year, category):
    fields = {item["field"]: item["value"] for item in record["fields"]}
    if fields.get("ntv-hakone-category") != category or fields.get("ntv-hakone-pagetype") != "動画":
        return None
    if not fields.get("ntv-articledate", "").startswith(f"{year}-01-"):
        return None
    title = TITLE.match(fields.get("title", ""))
    movie = MOVIE.fullmatch(fields.get("url", ""))
    if not title or not movie:
        return None
    section = int(title[1] or title[2])
    if section not in range(1, 11) or fields.get("ntv-hakone-section") != f"{section}区":
        return None
    thumbnail = fields.get("ntv-hakone-thumbnail", "").removeprefix(ORIGIN)
    length = fields.get("ntv-hakone-video-length", "")
    return str(section), {
        "path": movie[1],
        "thumbnail": thumbnail if THUMBNAIL.fullmatch(thumbnail) else "",
        "duration": length if re.fullmatch(r"(?:\d+:)?\d{1,2}:\d{2}", length) else "",
    }


def fetch_year(year):
    category = f"第{year-1924}回箱根駅伝区間ダイジェスト"
    query = {
        "filter": f'filter(ntv-hakone-category:"{category}") and (filter(ntv-hakone-pagetype:"動画"))',
        "start": 0, "count": 50,
        "sort": [{"type": "string", "field": "ntv-articledate", "order": "descending"}],
        "resultFields": FIELDS,
    }
    videos = {}
    while True:
        url = ENDPOINT + "?" + urlencode({"persisted": SEARCH_ID, "json": json.dumps(query, ensure_ascii=False, separators=(",", ":"))})
        with urlopen(Request(url, headers={"User-Agent": "Hakone archive link index"}), timeout=15) as response:
            page = json.load(response)
        matches = page["matches"]
        for record in matches:
            item = candidate(record, year, category)
            if item:
                videos.setdefault(*item)
        query["start"] += len(matches)
        if not matches or query["start"] >= page["totalCount"] or len(videos) == 10:
            return videos


def main():
    previous = json.loads(OUTPUT.read_text().removeprefix(PREFIX).strip().removesuffix(";")) if OUTPUT.exists() else {}
    years = range(1987, datetime.now(ZoneInfo("Asia/Tokyo")).year + 1)
    successes = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {year: pool.submit(fetch_year, year) for year in years}
        for year, future in futures.items():
            try:
                videos = future.result()
            except (OSError, ValueError, KeyError, TypeError) as error:
                print(f"{year}: {error}", file=sys.stderr)
                continue
            successes += 1
            if videos:
                current = previous.setdefault(str(year), {})
                for section, video in videos.items():
                    old = current.get(section, {})
                    if old.get("path") == video["path"]:
                        video["thumbnail"] = video["thumbnail"] or old.get("thumbnail", "")
                        video["duration"] = video["duration"] or old.get("duration", "")
                    current[section] = video
    if not successes or not previous:
        raise SystemExit("The official archive returned no usable data.")
    ordered = {y: dict(sorted(items.items(), key=lambda item: int(item[0]))) for y, items in sorted(previous.items())}
    OUTPUT.write_text(PREFIX + json.dumps(ordered, ensure_ascii=False, indent=2) + ";\n")
    print(f"{sum(map(len, ordered.values()))} digest videos indexed across {len(ordered)} years")


if __name__ == "__main__":
    main()
