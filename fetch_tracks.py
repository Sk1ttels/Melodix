import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_FILE = ROOT / "data" / "tracks.json"

SEEDS = [
    # Global
    ("The Weeknd Blinding Lights", "global", "en", "English", "US", "🇺🇸"),
    ("Dua Lipa Levitating", "global", "en", "English", "GB", "🇬🇧"),
    ("Harry Styles As It Was", "global", "en", "English", "GB", "🇬🇧"),
    ("Billie Eilish bad guy", "global", "en", "English", "US", "🇺🇸"),
    ("Imagine Dragons Believer", "global", "en", "English", "US", "🇺🇸"),
    ("Daft Punk Get Lucky", "global", "en", "English", "FR", "🇫🇷"),
    # Ukraine
    ("Kalush Orchestra Stefania", "ua", "uk", "Українська", "UA", "🇺🇦"),
    ("Океан Ельзи Обійми", "ua", "uk", "Українська", "UA", "🇺🇦"),
    ("Jerry Heil Teresa & Maria", "ua", "uk", "Українська", "UA", "🇺🇦"),
    ("Klavdia Petrivna Знайди мене", "ua", "uk", "Українська", "UA", "🇺🇦"),
    ("DOROFEEVA Щоб не було", "ua", "uk", "Українська", "UA", "🇺🇦"),
    ("Go_A Shum", "ua", "uk", "Українська", "UA", "🇺🇦"),
    # Asia (K-Pop / J-Pop)
    ("BTS Dynamite", "asia", "ko", "Корейська", "KR", "🇰🇷"),
    ("BLACKPINK Pink Venom", "asia", "ko", "Корейська", "KR", "🇰🇷"),
    ("PSY Gangnam Style", "asia", "ko", "Корейська", "KR", "🇰🇷"),
    ("YOASOBI Idol", "asia", "ja", "Японська", "JP", "🇯🇵"),
    ("Kenshi Yonezu Kick Back", "asia", "ja", "Японська", "JP", "🇯🇵"),
    # Latin
    ("Luis Fonsi Despacito", "latin", "es", "Іспанська", "PR", "🇵🇷"),
    ("Bad Bunny Tití Me Preguntó", "latin", "es", "Іспанська", "PR", "🇵🇷"),
    ("Shakira Waka Waka", "latin", "es", "Іспанська", "CO", "🇨🇴"),
    ("Rosalía DESPECHÁ", "latin", "es", "Іспанська", "ES", "🇪🇸"),
    ("J Balvin Mi Gente", "latin", "es", "Іспанська", "CO", "🇨🇴"),
]


def itunes_search(query: str) -> dict | None:
    url = f"https://itunes.apple.com/search?term={urllib.parse.quote(query)}&entity=song&limit=1"
    req = urllib.request.Request(url, headers={"User-Agent": "MelodixFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=12) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    results = data.get("results") or []
    return results[0] if results else None


def main() -> None:
    existing = []
    if OUT_FILE.exists():
        try:
            existing = json.loads(OUT_FILE.read_text(encoding="utf-8"))
        except Exception:
            existing = []

    by_key = {
        f"{(t.get('artist') or '').lower()}::{(t.get('title') or '').lower()}": t
        for t in existing
    }

    added = 0
    updated = 0

    for idx, (query, category, lang_code, language, country, flag) in enumerate(SEEDS, start=1):
        try:
            item = itunes_search(query)
        except Exception as exc:
            print(f"[WARN] {query}: {exc}")
            continue

        if not item or not item.get("previewUrl"):
            print(f"[SKIP] No preview for: {query}")
            continue

        title = item.get("trackName", "").strip()
        artist = item.get("artistName", "").strip()
        key = f"{artist.lower()}::{title.lower()}"

        record = {
            "id": f"it_{item.get('trackId', idx)}",
            "title": title,
            "artist": artist,
            "year": (item.get("releaseDate") or "")[:4] or "—",
            "genre": item.get("primaryGenreName") or "Pop",
            "language": language,
            "lang_code": lang_code,
            "country": country,
            "flag": flag,
            "categories": [category, "world"],
            "cover": (item.get("artworkUrl100") or "").replace("100x100", "400x400"),
            "previewUrl": item["previewUrl"],
            "query": query,
            "updatedAt": time.strftime("%Y-%m-%d"),
        }

        if key in by_key:
            prev = by_key[key]
            prev["previewUrl"] = record["previewUrl"]
            prev["cover"] = record["cover"] or prev.get("cover")
            prev["categories"] = sorted(set((prev.get("categories") or []) + record["categories"]))
            prev["updatedAt"] = record["updatedAt"]
            updated += 1
        else:
            by_key[key] = record
            added += 1

        time.sleep(0.25)

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    final_list = list(by_key.values())
    OUT_FILE.write_text(json.dumps(final_list, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Done. Total: {len(final_list)} (added={added}, updated={updated}) -> {OUT_FILE}")


if __name__ == "__main__":
    main()