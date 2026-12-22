import json
import urllib.parse
import urllib.request

QUERIES = [
    ("ukraine pop", "UA", "uk", "world-mix"),
    ("synthwave", "US", "en", "world-mix"),
    ("anime ost", "JP", "ja", "games"),
    ("video game soundtrack", "US", "en", "games"),
]

out = []
seen = set()

for term, country, lang, pack in QUERIES:
    url = f"https://itunes.apple.com/search?term={urllib.parse.quote(term)}&media=music&limit=50"
    with urllib.request.urlopen(url, timeout=15) as r:
        data = json.loads(r.read().decode("utf-8"))

    for item in data.get("results", []):
        tid = str(item.get("trackId", ""))
        preview = item.get("previewUrl")
        if not tid or not preview or tid in seen:
            continue
        seen.add(tid)
        out.append({
            "id": f"it-{tid}",
            "title": item.get("trackName", ""),
            "artist": item.get("artistName", ""),
            "country": country,
            "lang": lang,
            "region": country.lower(),
            "pack": pack,
            "previewUrl": preview,
            "snippetStartSec": 5,
            "coverUrl": item.get("artworkUrl100", "").replace("100x100", "600x600"),
        })

with open("tracks.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)

print(f"Saved {len(out)} tracks to tracks.json")
