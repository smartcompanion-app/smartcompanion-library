---
'@smartcompanion/data': minor
'@smartcompanion/services': minor
'@smartcompanion/ui': minor
---

The data can hold the guide's map, and `sc-page-map` shows it, offline too. The new optional `map` refers to a PMTiles archive listed in `assets`, with the bounds, zoom levels and attribution of the map. A raster archive is drawn as it is; a vector archive with the MapLibre style the data names in `style`, whose fonts and icons are assets listed in `styleFiles`. Being an asset, the archive is downloaded with the other files by the offline load service, and removed once the data no longer lists it.

- `data`: `GuideMap`, `ResolvedGuideMap`, `MapUpdater` and `MapService`. `DataUpdater` stores the map and removes it when the data has none.
- `services`: `ServiceFacade.getMapService()`.
- `ui`: without `mapStyleUrl` or `tileUrlTemplate`, `sc-page-map` shows the map of the data, read with range requests. Where a response holds the whole file instead (a service worker without a range plugin, a file server without range support), it reads the file once. The style of a vector map reads the archive through its `pmtiles://` sources, and its fonts and icons from the device once downloaded; the library ships no style, fonts or icons of its own. Routes that pass map props keep working as before. New dependency: `pmtiles`, pinned to an exact version.

An app built with an earlier version downloads the archive without showing it: ship the app update before adding a map to its data. An app that lists its downloaded files itself has to list `.pmtiles` files, and for a vector map `.json` and `.pbf` files, or it downloads them on every start.
