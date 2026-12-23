# Data format

The complete reference for the SmartCompanion data format. The normative source is the JSON Schema:

- **v1.2** — <https://smartcompanion-app.github.io/data-format/v1.2/schema.json> (current)
- **v1.1** — <https://smartcompanion-app.github.io/data-format/v1.1/schema.json>
- **v1.0** — <https://smartcompanion-app.github.io/data-format/v1.0/schema.json>

The specification and its examples live in [`smartcompanion-app/data-format`](https://github.com/smartcompanion-app/data-format).

## Versioning

The schema is versioned `major.minor`.

| Bump | Meaning |
| --- | --- |
| **minor** | Additive only. A file valid against `v1.0` is still valid against `v1.1`. |
| **major** | Breaking. A file valid against the old major may not validate against the new one. |

| Version | What it added |
| --- | --- |
| v1.0 | The core: `checksum`, `assets`, `stations`, `languages`, `texts`, plus optional `tours`, `pins` and `server`. |
| v1.1 | The optional `share` attribute — a URL for recommending the guide. |
| v1.2 | The optional `map` attribute — the guide's map, for offline use too. |

There is no version field inside the file. A `v1.0` file is a valid `v1.1` file, so the app reads either.

## Top-level object

The document is a single JSON object. `additionalProperties` is `false`: any key not listed here is a validation error.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| [`checksum`](#checksum) | string | **yes** | Change-detection token |
| [`assets`](#assets) | array | **yes** | Every media file, with its URL. At least one. |
| [`stations`](#stations) | array | **yes** | The points of interest. At least one. |
| [`languages`](#languages) | array | **yes** | Selectable languages. At least one. |
| [`texts`](#texts) | array | **yes** | Interface strings. At least one. |
| [`tours`](#tours) | array | no | Groupings of stations |
| [`pins`](#pins) | array | no | Four-digit access codes |
| [`server`](#server) | array | no | Local server IPs for faster in-house downloads |
| [`share`](#share) | string | no | URL offered in the share sheet *(v1.1)* |
| [`map`](#map) | object | no | The guide's map *(v1.2)* |

---

## `checksum`

```json
"checksum": "2026-10-01-001"
```

An arbitrary string the app uses to detect that the content changed.

The app keeps the content it loaded in the device's storage. On every start it fetches `data.json` again, but it only replaces what it stored when the `checksum` differs from the stored one. That holds online and offline alike.

**Change it every time you edit the file.** Any value works — a date, a counter, a git hash. What matters is that it differs from the previous one.

:::danger[The most common mistake]

Editing content and leaving `checksum` alone. Every visitor who opened the guide before keeps the old content, because as far as their device can tell nothing changed. If an update did not show up, check this first.

:::

---

## `assets`

Every downloadable file — audio, images — is declared once here and referenced by id elsewhere.

```json
{
  "id": "a1de",
  "language": "de",
  "title": "Der Bär",
  "duration": 92,
  "filename": "a1de.mp3",
  "externalUrl": "https://example.org/assets/a1de.mp3"
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | **yes** | Unique across all assets. Referenced from `stations.images`, `stations.audios` and `tours.images`. |
| `filename` | string | **yes** | File name with extension, no path. The local name when cached offline. |
| `externalUrl` | string | **yes** | The URL the file is downloaded from — absolute, or relative to the app for [bundled content](./media.md#bundling-the-content-with-the-app). |
| `language` | string | no | Two- or three-letter code, e.g. `de`. Set it on audio; leave it off images. |
| `title` | string | no | Display title, e.g. an audio track name |
| `duration` | number | no | Length in seconds, shown next to the track in the track list of `sc-page-multi-audio-station`. Without it the list shows no length. Nothing else reads it: playback, the seek bar and listening time take the length from the file. |

**Conventions worth following**

- Keep `filename` unique across the whole file. It becomes the name on disk in offline mode.
- Set `language` on audio, leave it off images. Images are normally shared between the language variants of a station.

---

## `stations`

A station is a point of interest. **One entry per language**: the same `id` and `number`, a different `language`, `title` and `audios`.

```json
{
  "id": "s1",
  "language": "de",
  "number": "1",
  "title": "Bär",
  "subtitle": "Ursus arctos",
  "description": "Der Braunbär war …",
  "latitude": 47.2692,
  "longitude": 11.4041,
  "images": ["i11", "i12"],
  "audios": ["a1de"]
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | **yes** | Shared across the language variants of the same station |
| `language` | string | **yes** | Which language this variant is in. Pattern `^[a-z]{2,3}$`. |
| `number` | string | **yes** | What the visitor types on the keypad and reads on the sign. A **string**. |
| `title` | string | **yes** | Station name in this language |
| `images` | array of string | **yes** | Asset ids of the station's pictures. At least one; the default app needs two. |
| `subtitle` | string | no | Secondary line under the title |
| `description` | string | no | Longer text shown with the station |
| `audios` | array of string | no | Asset ids of the audio for this station in this language. The default app needs exactly one. |
| `latitude` | number | no | −90 to 90. Only needed for a map. |
| `longitude` | number | no | −180 to 180 |

[Stations](./stations.md) covers the practical side — numbering, ordering, and [what the default app expects](./stations.md#what-the-default-app-expects) beyond the schema.

---

## `languages`

```json
"languages": [
  { "language": "de", "title": "Deutsch" },
  { "language": "en", "title": "English" }
]
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `language` | string | **yes** | Code, pattern `^[a-z]{2,3}$` |
| `title` | string | **yes** | The language's name **written in that language** — `Deutsch`, not `German` |

With a single language, the app selects it and skips the language screen. With several, the visitor picks one on first launch — or the link they opened chose it already, see [Languages](./languages.md#preselecting-a-language).

---

## `texts`

Interface strings, as flat `(language, key, value)` triples.

```json
{ "language": "en", "key": "menu-overview", "value": "Overview" }
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `language` | string | **yes** | Code, pattern `^[a-z]{2,3}$` |
| `key` | string | **yes** | Identifier the app looks up |
| `value` | string | **yes** | Translated text |

Provide every key for every language you list. A missing key does not fail; the app shows a stand-in made from the key — lower-cased, with its first `-` and its first `_` turned into spaces, so `menu-overview` reads `menu overview` — which a visitor will notice. [UI texts](./ui-texts.md) lists every key.

---

## `tours`

Optional. A tour groups stations into a route. Like stations, **one entry per language**.

```json
{
  "id": "tour1",
  "language": "de",
  "title": "Rundgang durch den Zoo",
  "description": "Ein Rundgang von 45 Minuten.",
  "number": "1",
  "default": true,
  "stations": ["s1", "s2", "s3"],
  "images": ["i11"]
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | **yes** | Shared across language variants |
| `language` | string | **yes** | Which language this variant is in |
| `title` | string | **yes** | Tour name in this language |
| `default` | boolean | **yes** | Exactly one tour should be `true` |
| `stations` | array of string | **yes** | The stations in this tour. At least one. |
| `images` | array of string | **yes** | Asset ids for the tour |
| `number` | string | no | Tour number, for visitors |
| `description` | string | no | Longer text |

:::warning[`tours.stations` holds station ids]

The library looks each entry up as a station **`id`**. The schema's description calls them station numbers; in data where ids and numbers coincide, as in most examples, the difference never shows. Where they differ, write ids.

:::

The default app does not show tours; they are used by apps that route to the tour pages. See [Tours](./tours.md).

---

## `pins`

Optional. Four-digit codes that gate access to the guide.

```json
"pins": ["1234", "5678"]
```

Each entry must match `^[0-9]{4}$`. If the array is present, the app shows a PIN screen after loading and continues only once the visitor enters one of the listed codes. A correct code is remembered on the device for six hours by default.

This is a turnstile, not a security control — the codes sit in a file anyone can download. See [Access and sharing](./access-and-sharing.md).

---

## `server`

Optional. IP addresses of servers on the venue's own network.

```json
"server": ["192.168.1.50"]
```

Meant for local downloads on the venue network. Two caveats: the default app does not use the list, and the library reads it from a key named **`servers`**, not `server` — so a file that follows the schema's spelling never delivers it. See [Access and sharing](./access-and-sharing.md#local-download-servers).

---

## `share`

*Added in v1.1.* Optional. A URL offered when the visitor uses the share item in the menu.

```json
"share": "https://guide.example.org/"
```

Normally the public URL of your deployment. The menu item only appears when this is set **and** the device can share. See [Access and sharing](./access-and-sharing.md#sharing).

---

## `map`

*Added in v1.2.* Optional. The map `sc-page-map` shows: a [PMTiles](https://docs.protomaps.com/pmtiles/) archive, one file holding every tile, listed in `assets` like any other file. A raster archive (PNG or JPEG tiles) is drawn as it is. A vector archive is drawn with a [MapLibre style](https://maplibre.org/maplibre-style-spec/) that the data brings along, together with the fonts and icons the style loads.

```json
"assets": [
  { "id": "map", "filename": "map-2026-12.pmtiles", "externalUrl": "https://example.org/assets/map-2026-12.pmtiles" }
],
"map": {
  "asset": "map",
  "bounds": { "north": 47.58308, "south": 47.578141, "east": 12.171476, "west": 12.166456 },
  "minZoom": 17,
  "maxZoom": 18,
  "attribution": "© basemap.at"
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `asset` | string | **yes** | Id of the asset holding the archive. Leave `language` off that asset, so it is downloaded whatever the language. |
| `bounds` | object | **yes** | The area visitors can move the map in: `north`, `south`, `east`, `west`, in decimal degrees |
| `minZoom` | number | no | Lowest zoom level; the map opens at it. Defaults to the archive's lowest. |
| `maxZoom` | number | no | Highest zoom level. Defaults to the archive's highest; above it, the last level's tiles are enlarged. |
| `attribution` | string | no | Credit for the map, shown on it. HTML is allowed, e.g. `&copy;`. |
| `style` | string | for a vector archive | Id of the asset holding the style (`style.json`) |
| `styleFiles` | string[] | no | Ids of the assets the style loads: its glyphs and its sprite |

A map that lacks `asset` or a complete `bounds` is ignored, with a warning in the console.

### A vector map

The style is an ordinary MapLibre style, with three rules:

- **The archive** is a source whose `url` starts with `pmtiles://`, e.g. `"url": "pmtiles://map.pmtiles"`. The app points every such source at the archive of `asset`, wherever the file is.
- **Glyphs and sprite** may be given relative to the style, e.g. `"glyphs": "fonts/{fontstack}/{range}.pbf"` and `"sprite": "sprites/light"`. They are resolved against the style's `externalUrl`.
- **Every file the style loads** is an asset, listed in `styleFiles`, whose `externalUrl` is the url the style loads it from: one glyph file per font and range of 256 characters, and the sprite's `.json` and `.png`, with `@2x` for sharp screens. Once downloaded, the app reads these files from the device instead of their urls.

```json
"assets": [
  { "id": "map", "filename": "map-1.pmtiles", "externalUrl": "https://example.org/assets/map-1/map.pmtiles" },
  { "id": "map-style", "filename": "map-1-style.json", "externalUrl": "https://example.org/assets/map-1/style.json" },
  { "id": "map-font", "filename": "map-1-noto-sans-regular-0-255.pbf", "externalUrl": "https://example.org/assets/map-1/fonts/Noto%20Sans%20Regular/0-255.pbf" },
  { "id": "map-sprite", "filename": "map-1-sprites-light.json", "externalUrl": "https://example.org/assets/map-1/sprites/light.json" }
],
"map": {
  "asset": "map",
  "bounds": { "north": 47.291, "south": 47.2745, "east": 12.855, "west": 12.806 },
  "style": "map-style",
  "styleFiles": ["map-font", "map-sprite"]
}
```

A label needing a font range that is not listed is not drawn offline. List the ranges the names on the map need — for names in Latin script `0-255` is often enough — rather than every range of a font: each is about 70 KB. The [Leon example](https://github.com/smartcompanion-app/data-format) builds such a map, from [Protomaps' OpenStreetMap build](https://docs.protomaps.com/basemaps/downloads) and the light style of [`@protomaps/basemaps`](https://github.com/protomaps/basemaps).

A vector archive without a style, or a style that cannot be read, leaves the map blank, with the stations still on it.

With [offline support](../features/offline.md#the-map), the archive is downloaded with the other files. Replace it under a new file name, as any other asset — see [Media](./media.md#4-stable-urls) — and check that the tiles' licence allows offline copies: OpenStreetMap's tile servers do not.

---

## Checklist

A schema validator checks shape. These are the things it cannot check, and they are where the real bugs live:

- [ ] Every id in `stations.images` and `stations.audios` exists in `assets`
- [ ] Every id in `tours.images` exists in `assets`
- [ ] Every entry in `tours.stations` is an existing station `id`
- [ ] Every station exists in **every** language listed in `languages`
- [ ] Every `texts` key exists in every language
- [ ] Every `externalUrl` loads over HTTPS, with CORS allowed if it is on another host — see [Media](./media.md)
- [ ] `checksum` differs from the previously published version
- [ ] Exactly one tour has `"default": true`, if you use tours
- [ ] `map.asset`, if there is a map, exists in `assets` and has no `language`

A short script covers the reference checks:

```python title="check.py"
import json
import sys

d = json.load(open(sys.argv[1], encoding="utf-8"))
asset_ids = {a["id"] for a in d["assets"]}
languages = {l["language"] for l in d["languages"]}
station_ids = {s["id"] for s in d["stations"]}
problems = []

for s in d["stations"]:
    for ref in s.get("images", []) + s.get("audios", []):
        if ref not in asset_ids:
            problems.append("station %s/%s references unknown asset %s" % (s["id"], s["language"], ref))

for t in d.get("tours", []):
    for ref in t["stations"]:
        if ref not in station_ids:
            problems.append("tour %s references unknown station %s" % (t["id"], ref))
    for ref in t["images"]:
        if ref not in asset_ids:
            problems.append("tour %s references unknown asset %s" % (t["id"], ref))

by_language = {}
for s in d["stations"]:
    by_language.setdefault(s["language"], set()).add(s["id"])
for language in languages:
    for missing in sorted(station_ids - by_language.get(language, set())):
        problems.append("station %s missing in %s" % (missing, language))

keys = {t["key"] for t in d["texts"]}
for language in languages:
    present = {t["key"] for t in d["texts"] if t["language"] == language}
    for missing in sorted(keys - present):
        problems.append("text %s missing in %s" % (missing, language))

print("\n".join(problems) or "no problems found")
```

```bash
python check.py data.json
```
