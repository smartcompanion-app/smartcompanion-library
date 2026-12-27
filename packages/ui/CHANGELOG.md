# @smartcompanion/ui

## 2.6.0

### Minor Changes

- [#184](https://github.com/smartcompanion-app/smartcompanion-library/pull/184) [`259a6f0`](https://github.com/smartcompanion-app/smartcompanion-library/commit/259a6f06329dc38924fa67bc79eaf0a4381a2da6) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Screen readers can name every button: icon-only buttons have English names, icons are hidden from screen readers, and the loading spinner and progress bar are named. The slideshow's arrows are keyboard buttons, the multi-track page's audio list is made of buttons, the keypad entry and the PIN error are announced, and the station image list is a proper list, whose card headers are no longer buttons that do nothing.

## 2.5.0

### Minor Changes

- [#180](https://github.com/smartcompanion-app/smartcompanion-library/pull/180) [`b6873de`](https://github.com/smartcompanion-app/smartcompanion-library/commit/b6873deb0b403cd170e4cf3f27ddf58e0c2a5acb) Thanks [@stefanhuber](https://github.com/stefanhuber)! - The data can hold the guide's map, and `sc-page-map` shows it, offline too. The new optional `map` refers to a PMTiles archive listed in `assets`, with the bounds, zoom levels and attribution of the map. A raster archive is drawn as it is; a vector archive with the MapLibre style the data names in `style`, whose fonts and icons are assets listed in `styleFiles`. Being an asset, the archive is downloaded with the other files by the offline load service, and removed once the data no longer lists it.
  
  - `data`: `GuideMap`, `ResolvedGuideMap`, `MapUpdater` and `MapService`. `DataUpdater` stores the map and removes it when the data has none.
  - `services`: `ServiceFacade.getMapService()`.
  - `ui`: without `mapStyleUrl` or `tileUrlTemplate`, `sc-page-map` shows the map of the data, read with range requests. Where a response holds the whole file instead (a service worker without a range plugin, a file server without range support), it reads the file once. The style of a vector map reads the archive through its `pmtiles://` sources, and its fonts and icons from the device once downloaded; the library ships no style, fonts or icons of its own. Routes that pass map props keep working as before. New dependency: `pmtiles`, pinned to an exact version.
  
  An app built with an earlier version downloads the archive without showing it: ship the app update before adding a map to its data. An app that lists its downloaded files itself has to list `.pmtiles` files, and for a vector map `.json` and `.pbf` files, or it downloads them on every start.

## 2.4.0

No changes in this release.

## 2.3.0

### Patch Changes

- [#168](https://github.com/smartcompanion-app/smartcompanion-library/pull/168) [`f5ced3d`](https://github.com/smartcompanion-app/smartcompanion-library/commit/f5ced3dcdedf63cd70b1b2e9d6304eb1fff3eda7) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update maplibre-gl to 6.21.0, with the matching worker shipped with `sc-page-map`, and swiper to 14.5.0. Among maplibre-gl's fixes are a click on the map that did not fire on iOS, and a map removed after a lost WebGL context staying in memory.

## 2.2.0

### Minor Changes

- [#158](https://github.com/smartcompanion-app/smartcompanion-library/pull/158) [`bbf4b71`](https://github.com/smartcompanion-app/smartcompanion-library/commit/bbf4b7135550e4e3eb11f33f6976aa8dbbe9c506) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Require Node 22 or newer (`engines.node: >=22`). Node 20 reached its end of life in April 2026. The packages are tested on Node 22, 24 and 26.

### Patch Changes

- [#159](https://github.com/smartcompanion-app/smartcompanion-library/pull/159) [`d024c38`](https://github.com/smartcompanion-app/smartcompanion-library/commit/d024c38ba5a2ea8ce83f96b0c96824f89a419c0f) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update maplibre-gl to 6.19.0, with the matching worker shipped with `sc-page-map`, and swiper to 14.4.0. Among maplibre-gl's fixes are maps that stopped loading after iOS shut down their background workers, and a map shrinking to a single pixel when it resizes after a lost WebGL context.

## 2.1.1

No changes in this release.

## 2.1.0

### Minor Changes

- [#148](https://github.com/smartcompanion-app/smartcompanion-library/pull/148) [`105fd03`](https://github.com/smartcompanion-app/smartcompanion-library/commit/105fd030faddf1d9f395b8f0a8a13b74d264fc7b) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Require `@smartcompanion/native-audio-player` 2. It renames the `skip` state to `skipped` and reports `stop()` as `stopped` instead of `paused`. `AudioPlayerService` follows the new names, and types `AudioPlayerUpdate.state` as the player's states, so a renamed state no longer goes unnoticed.
  
  The player's `progress` event replaces polling the position. `registerUpdateListener()` reports it as a `progress` update with `position` and `duration`. The audio pages take their slider from it instead of asking every 800 ms, and `CollectibleAudioPlayerService` measures listening time from it instead of from `getPosition()`. A stop no longer carries listening time over into the next start.
  
  A completed audio stays rewound on `sc-page-station` and `sc-page-multi-audio-station`. Their default rewound it again with a seek, which resumes playback, so the audio started over.
  
  `registerUpdateListener()` replaces the listeners of an earlier registration, so a page that handed the player to the next one no longer leaves its listeners running, and `CollectibleAudioPlayerService` no longer counts the jump back to the start of a completed audio as listening time.

### Patch Changes

- [#151](https://github.com/smartcompanion-app/smartcompanion-library/pull/151) [`2194e2b`](https://github.com/smartcompanion-app/smartcompanion-library/commit/2194e2b362f78edb3dd8590fc82b5c7b47a05203) Thanks [@stefanhuber](https://github.com/stefanhuber)! - `sc-page-station`, `sc-page-station-image-list` (and with it `sc-page-tabbed-station-list`) and `sc-page-tour-list` render a station or tour without images instead of failing on it, and `sc-page-multi-audio-station` leaves out the duration of an audio that has none instead of showing `0NaN:0NaN`.
  
  The props that default to `null` (`tourId`, `defaultBackButtonHref`, and `stationId` on `sc-page-stations`) are typed `string | null`.

## 2.0.1

### Patch Changes

- [#144](https://github.com/smartcompanion-app/smartcompanion-library/pull/144) [`a616e56`](https://github.com/smartcompanion-app/smartcompanion-library/commit/a616e562682624132d5bcfae773f50f80548f239) Thanks [@stefanhuber](https://github.com/stefanhuber)! - `sc-page-stations`, `sc-page-station` and `sc-page-multi-audio-station` share their audio player through a Stencil mixin again, in place of the `ReactiveAudioPlayer` helper. Their behaviour does not change. A Stencil app building these pages from the collection needs Stencil 4.44 or later: an older compiler drops the mixin's properties from a library's collection without an error, and the pages render blank. `@stencil/core >=4.44.0` is an optional peer dependency of `@smartcompanion/ui` for that reason.

- [#142](https://github.com/smartcompanion-app/smartcompanion-library/pull/142) [`d115aa2`](https://github.com/smartcompanion-app/smartcompanion-library/commit/d115aa2b8d58e554c53c1a9974b25cecddd0cba9) Thanks [@stefanhuber](https://github.com/stefanhuber)! - `sc-page-stations` and `sc-page-station` support stations with a single image, without audio, or with several audios. A station with one image shows it on its card too. A station without audio stays in the list with the play button and seek bar disabled, and the player skips it. The pages map a station's position in the list to the playlist through its id, so a station with several audios no longer moves every later station onto the wrong track. `AudioPlayerService` answers the lookups this needs. `getIndexByStationId()` returns -1 for a station without audio, an unknown station or `'default'`, where it fell back to 0 before. The new `getNextIndexByStationId()` and `getPrevIndexByStationId()` find the nearest track after or before a station. `getPlayerItems()` no longer throws for a station without `audios`. The `AudioPlayer` contract in `@smartcompanion/ui` requires the two new methods.

## 2.0.0

### Major Changes

- [#127](https://github.com/smartcompanion-app/smartcompanion-library/pull/127) [`c0ff89f`](https://github.com/smartcompanion-app/smartcompanion-library/commit/c0ff89f755e3e81892264efada5f69623b16c56a) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Move to Ionic 9. Ionic 9 no longer lets `ion-router` drive an `ion-nav`, so an app
  built that way renders an empty page. Routing now goes through
  `ion-router-outlet`, which holds only the current page; the page stack is the
  browser history.
  
  Migrating an app:
  
  - Replace `<ion-nav id="main" />` with
    `<ion-router-outlet swipeGesture={false} id="main" />`. The `<ion-route>`
    definitions stay as they are. Swipe-to-go-back is gone either way: in a
    Stencil app nothing hands the outlet a swipe handler. `swipeGesture={false}`
    states that, and keeps it off should Ionic ever wire one up.
  - Update `@ionic/core` to `^9.0.0` (the peer range of `@smartcompanion/services`).
  - `RoutingService.pushReplace()` and `pushReplaceCurrent()` are both
    `replace()`, and `pop()` is `back()`. `replace()` overwrites the current
    history entry, so back never returns to the loading,
    language, pin or error page.
  - Code that asked `ion-nav` for the active page, e.g. an Android `backButton`
    listener calling `document.querySelector('ion-nav').getActive()`, asks the
    outlet instead: `(await document.querySelector('ion-router-outlet').getRouteId())?.element.localName`
    is the tag of the page on screen.
  - Custom facades passed to `sc-page-station`, `sc-page-stations` or
    `sc-page-multi-audio-station` need `getRoutingService()`; `ServiceFacade`
    already has it.
  
  Back buttons now follow the history: a station opened from the map returns to
  the map, one opened from a list returns to the list. Where there is nothing to
  go back to, e.g. after a deep link, they go to `defaultBackButtonHref`, or to
  `/`. Before, `sc-page-station` and `sc-page-multi-audio-station` showed no back
  button at all in that case.
  
  What changes for users: going back rebuilds the previous page, because the
  outlet does not keep it, so a list returns to its top and a tabbed list to its
  first tab. Page transitions stay as they were: pushing a page, going back,
  and the menu, language selection and leaving the loading page all animate.
  
  `MenuService` now drives the `ion-menu` element instead of importing Ionic's
  `menuController`. Under Ionic 9 that import resolved to a second controller
  that no menu registers with, so the menu stayed open after choosing an entry.

### Patch Changes

- [#119](https://github.com/smartcompanion-app/smartcompanion-library/pull/119) [`39db409`](https://github.com/smartcompanion-app/smartcompanion-library/commit/39db40923342e08c17453fd2ee654a516f77ac33) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update the bundled swiper to 14.3.0, a minor release. The image slideshow and
  station list tests pass unchanged.

- [#129](https://github.com/smartcompanion-app/smartcompanion-library/pull/129) [`5e34c2e`](https://github.com/smartcompanion-app/smartcompanion-library/commit/5e34c2e6c475e994ee7ff44194ea6328b5361e8f) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update maplibre-gl to 6.14.0 and ship its worker with `sc-page-map`. From 6.11
  maplibre loads the worker from a file next to its own module, which a Stencil
  build does not have, so every map logged "Worker failed to load". The worker
  now comes along as a component asset that Stencil copies into the app's build,
  and the map points maplibre at it -- no change needed in the apps.
  
  maplibre-gl is pinned to an exact version, so the map code an app bundles is
  always the version its worker was copied from.
  
  An app with a service worker that should show the map offline has to precache
  the worker too: it is `build/assets/maplibre-gl-worker.mjs`, which a glob like
  `**/*.{js,css,...}` does not match.

- [#127](https://github.com/smartcompanion-app/smartcompanion-library/pull/127) [`c0ff89f`](https://github.com/smartcompanion-app/smartcompanion-library/commit/c0ff89f755e3e81892264efada5f69623b16c56a) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Audio pages no longer stop each other's player. All of them drive the app's
  single audio player, and leaving one stopped it -- even after the next page had
  started it, which with `ion-router-outlet` is always the case, as the next page
  is created before the previous one is removed. Only the page whose audio is
  playing stops it now. Leaving a station page right after opening it also no
  longer fails with "Item with id … doesn't exist".

- [#132](https://github.com/smartcompanion-app/smartcompanion-library/pull/132) [`af9d133`](https://github.com/smartcompanion-app/smartcompanion-library/commit/af9d1335976efb455fd3d427d5b1bfdb9cc27007) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Export `TranslationKey`, the text keys the pages look up, and type
  `Translator.__` with it. The README lists which page needs which key. The
  `ServiceFacade` still satisfies the contract and accepts any key for an app's
  own texts.
- Updated dependencies []:
  - @smartcompanion/data@2.0.0

## 1.0.2

### Patch Changes

- [#102](https://github.com/smartcompanion-app/smartcompanion-library/pull/102) [`cbf998c`](https://github.com/smartcompanion-app/smartcompanion-library/commit/cbf998cc76e36f7b2b21c0ba5dab8f0d01640edc) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Keep every page's content clear of the Android navigation bar, not just
  `sc-page-stations`. Under an edge-to-edge WebView Ionic applies the bottom
  safe-area inset only in the components that own the bottom edge — in
  `@ionic/core` 8.8 exactly `ion-footer`, `ion-tab-bar`, `ion-toast` and
  `ion-picker-legacy`. `ion-content` has the hook but only `ion-modal` ever fills
  it, so any routed page whose content reaches the bottom edge had its lowest
  element obscured, `fullscreen` or not.

  `sc-page-station-list`, `sc-page-station-image-list`, `sc-page-tour-list`,
  `sc-page-station`, `sc-page-multi-audio-station`, `sc-page-pin`, `sc-page-error`
  and `sc-page-language` now set `--padding-bottom` on their `ion-content` through
  a shared mixin (`src/styles/_safe-area.scss`), which documents the mechanism and
  the ways it can be got wrong. `sc-page-language` keeps its own 12px as the base
  the inset is added to.

  `sc-page-stations` moves from the one-off `#player-list { margin-bottom: … }` of
  the previous release to that same general form; both measured identically on
  device (list bottom at 875 on a 923px screen). Where the inset is zero —
  browsers, Storybook, devices without a visible navigation bar — every one of
  these rules is inert and the pages are unchanged.

  Consumers can drop the `sc-page-stations #player-list { margin-bottom: … }`
  workaround and any app-level `--padding-bottom: var(--ion-safe-area-bottom)`
  block over these page tags.

  `sc-page-tabbed-station-list` is deliberately unchanged: its inner pages pick the
  inset up from the above, and that composes with the existing flat
  `ion-list { margin-bottom: 56px }` rather than doubling up, since `ion-tab-bar`'s
  real height under edge-to-edge is `56px + inset`. Worth confirming on device.

  Still uncovered: `sc-page-selection` and `sc-page-map` put their content in
  `slot="fixed"`, which `--padding-bottom` does not reach. The selection numpad is
  centred and clears the bar, but MapLibre's attribution control does sit in the
  navigation-bar strip and needs its own rule.

## 1.0.1

### Patch Changes

- [#97](https://github.com/smartcompanion-app/smartcompanion-library/pull/97) [`70a2c05`](https://github.com/smartcompanion-app/smartcompanion-library/commit/70a2c052cef4b7dbb708cc61dd6b4eb9d24f36f0) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Stop `sc-page-stations` from restyling the rest of the app. Its stylesheet
  selected `ion-header`, `ion-toolbar` and `ion-card` by bare element name, and
  the page components declare neither `shadow` nor `scoped`, so those rules were
  injected as global CSS and applied everywhere once the page had rendered.

  The visible symptom was on `sc-page-selection`: `ion-header { position:
absolute }` took the header out of flow, so Ionic computed no offset for the
  fullscreen content and the number input sat behind the toolbar wherever the
  status bar contributes a safe-area inset. Browsers and Storybook were fine,
  Android with edge-to-edge was not.

  Every rule now lives under `sc-page-stations`, matching what `page-station.scss`
  already does with `#station`. The page looks the same.

  One knock-on worth knowing: `ion-card` on `sc-page-multi-audio-station` and
  `sc-page-station-image-list` was picking up `margin-top: 0` and
  `margin-bottom: 10px` from this leak, so those cards go back to Ionic's default
  margins. Their spacing previously depended on whether the stations page had been
  visited first.

  `sc-page-selection` also drops the `margin-top: 50px` on its fixed-slot
  wrapper. That offset existed to push the number input clear of the leaked
  absolute header; with the header back in normal flow the content area already
  starts below it, and the input keeps its own 50px top margin. The input sits
  50px lower than the toolbar rather than 100px.

- [#100](https://github.com/smartcompanion-app/smartcompanion-library/pull/100) [`19fe62a`](https://github.com/smartcompanion-app/smartcompanion-library/commit/19fe62acf461c7e242b2676f504e8bdfc186688b) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Keep the `sc-page-stations` list clear of the Android navigation bar. The page
  renders `<ion-content fullscreen>`, so it spans the whole screen, and Ionic
  applies the bottom safe-area inset only to content inside a modal. The station
  list therefore ran to the bottom of the screen and its last card sat under the
  navigation bar — permanently, since the list is a vertical swiper whose viewport
  ended there too, so scrolling could not bring the card into view.

  `#player-list` now carries `margin-bottom: var(--ion-safe-area-bottom, 0px)`.
  This has to be a margin rather than padding: swiper sizes its viewport from the
  container's `clientHeight`, which includes padding, so `padding-bottom` would
  leave the container reaching the bottom of the screen and the slides would
  simply extend into the padded region.

  Consumers carrying the `sc-page-stations #player-list { margin-bottom: ... }`
  workaround can drop it. Where the inset is zero — browsers, Storybook, devices
  without a visible navigation bar — the rule is inert and the page is unchanged.

## 1.0.0

### Major Changes

- [#94](https://github.com/smartcompanion-app/smartcompanion-library/pull/94) [`52ca6f2`](https://github.com/smartcompanion-app/smartcompanion-library/commit/52ca6f23697e8576483b775e5b8cb155ddd698e3) Thanks [@stefanhuber](https://github.com/stefanhuber)! - First stable release.

  The three packages have been usable together for a while; what changes here is
  the promise. From 1.0.0 the public surface is settled and semver applies to it:
  a breaking change needs a major, and the entry points a package exposes are the
  ones it will keep exposing.

  What that surface is, per package:

  - **`@smartcompanion/data`** — the domain services and their updaters, the
    `Storage` interface with its browser and in-memory implementations, and the
    online and offline load services.
  - **`@smartcompanion/services`** — `ServiceFacade` and its accessors, plus
    `AudioPlayerService`, `MenuService` and `RoutingService`.
  - **`@smartcompanion/ui`** — the custom elements, and the entry points named in
    the package's `exports` map: the root, `./loader`, and `./dist/collection/*`.
    Deep imports into anything else were never intended as API and no longer
    resolve.

  Two requirements moved in this release and need attention when upgrading from
  0.10.x:

  - **`@smartcompanion/native-audio-player` 1.0 is now required** by
    `@smartcompanion/services`. The plugin renamed its player event, which this
    package handles internally, but the peer range no longer accepts 0.5.x.
  - **`sc-page-map` renders with maplibre-gl 6.** The component's own props are
    unchanged; an app that pinned maplibre 5 itself will need to move.

  Nothing else about using these packages changes. Most of the work leading here
  went into things that leave no trace in the API — the entry points are declared
  rather than implied, every component has a rendering test, the packages carry
  READMEs, and one API removal that shipped undocumented in 0.10.0 is now on the
  record.

### Minor Changes

- [#90](https://github.com/smartcompanion-app/smartcompanion-library/pull/90) [`bbec13f`](https://github.com/smartcompanion-app/smartcompanion-library/commit/bbec13f3a404dbd2a1ea370f5b626afba8307816) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update the bundled map renderer to maplibre-gl 6. `sc-page-map` behaves
  exactly as before — same props, same markers, same attribution and the same
  disabled rotation — but apps that bundle this package now pull maplibre 6
  instead of 5.

  maplibre 6 removed its default export, so the component imports `Map`,
  `Marker` and `AttributionControl` by name. This is internal; nothing in the
  component's own API changes.

  The stylesheet is now imported as `~maplibre-gl/dist/maplibre-gl.css`, the same
  form the station list already uses for swiper, rather than by a relative path
  into the repository root's `node_modules`. npm places maplibre 6 under
  `packages/ui/node_modules` rather than hoisting it, which the hard-coded path
  could not follow.

- [#81](https://github.com/smartcompanion-app/smartcompanion-library/pull/81) [`4d42dd5`](https://github.com/smartcompanion-app/smartcompanion-library/commit/4d42dd59d812f1f8da3ff68f651d2b70f165ba86) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Declare an `exports` map and `sideEffects` on `@smartcompanion/ui`, so the
  package states which entry points it supports instead of exposing every file it
  happens to ship. Two are public: the root, and `@smartcompanion/ui/loader` for
  `defineCustomElements`. Everything else — `dist/` internals and the bundled
  `src/` — is now closed.

  Nothing about the supported entry points changes: the root still resolves to the
  CommonJS build under Node and the ES module build under a bundler, exactly as
  `main` and `module` did before. Only paths that were never intended as API stop
  resolving, so an import reaching into `dist/` or `src/` directly needs to move
  to the root export.

  This is deliberately landing before 1.0. Adding an `exports` map to a package
  that already has one is a breaking change, so the window for doing it quietly
  closes at the first stable release.

### Patch Changes

- [#84](https://github.com/smartcompanion-app/smartcompanion-library/pull/84) [`69d718a`](https://github.com/smartcompanion-app/smartcompanion-library/commit/69d718a81cad89a98440673b2193e2c5b2b36e77) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Add a README to each package, and the `description`, `keywords`, `homepage`
  and `bugs` fields npm renders alongside it. `services` and `ui` had no README
  at all, so their npm pages showed nothing about what the package is or how to
  install it, and none of the three declared a description.

- [#89](https://github.com/smartcompanion-app/smartcompanion-library/pull/89) [`21cd3bb`](https://github.com/smartcompanion-app/smartcompanion-library/commit/21cd3bb14097df2e4d4fb3c0d105ec35b14770f8) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Update the bundled swiper to 14.1.0, a minor release with no API or markup
  changes. The station list and the image slideshow behave exactly as before.

## 0.10.0

### Minor Changes

- [#78](https://github.com/smartcompanion-app/smartcompanion-library/pull/78) [`4ca77a5`](https://github.com/smartcompanion-app/smartcompanion-library/commit/4ca77a59f1b1ec5fcb5aea42fab0f3b0e049545b) Thanks [@muhammadrafayasif](https://github.com/muhammadrafayasif)! - Render `sc-page-map` with maplibre-gl instead of leaflet, so the map can now
  draw vector tiles. Point the new `mapStyleUrl` prop at a style document to use
  one; `tileUrlTemplate` still takes a raster `{z}/{y}/{x}` template and behaves
  as before. Exactly one of the two must be set. Panning, zoom limits and
  attribution are unchanged, and rotation and pitch — which maplibre enables by
  default and leaflet had no concept of — are switched off, so the map handles
  the way it did before.

  Three things need attention when upgrading:

  - Station markers now carry the class `station-map-marker` instead of
    `station-map-icon`. Any app styling the old class must rename its selector;
    nothing warns if it doesn't.
  - Markers are anchored at their bottom edge rather than their centre, so a pin
    sits slightly higher relative to its coordinate. Custom marker CSS may need
    its offset adjusted.
  - `facade` and `mapBounds` are now typed as required in JSX. They were always
    needed at runtime, but TypeScript consumers who omitted them previously
    compiled and will now get an error.

  The map renderer is markedly heavier than leaflet — roughly 1 MB of JavaScript
  plus 70 KB of CSS, against leaflet's ~150 KB. That cost applies to every app
  bundling `sc-page-map`, including those that only ever show raster tiles.

### Patch Changes

- [#72](https://github.com/smartcompanion-app/smartcompanion-library/pull/72) [`376fd33`](https://github.com/smartcompanion-app/smartcompanion-library/commit/376fd336999f7ad90d1f592266cecfdae547e0bb) Thanks [@dependabot](https://github.com/apps/dependabot)! - Satisfy the rules newly enabled by `@stencil/eslint-plugin` 1.4.0, whose recommended preset grew from 12 to 24 rules. `@Element()` fields are now typed as their generated element interface (`HTMLScMarqueeElement` and friends) rather than plain `HTMLElement`, and the page components return a single `<Host>` instead of an array of children. Neither changes the rendered DOM.

- [#64](https://github.com/smartcompanion-app/smartcompanion-library/pull/64) [`1308858`](https://github.com/smartcompanion-app/smartcompanion-library/commit/13088588a7c9602fc82690ab9148aec566146b05) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Declare `engines.node: >=20` and `publishConfig.access` on all three packages, and correct the repository URL to the `git+https://` form npm expects. The `@smartcompanion/data` peer range in `services` and `ui` is now a `>=0.9.0` floor rather than a caret, so lockstep releases bump as minors instead of escalating to majors.

- [#71](https://github.com/smartcompanion-app/smartcompanion-library/pull/71) [`4c7d5a8`](https://github.com/smartcompanion-app/smartcompanion-library/commit/4c7d5a84b0e4ec8b548f696b831c77c6b11d0d9f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Update the bundled swiper to v14. The station list and the image slideshow render and behave exactly as before — v14 is a TypeScript rewrite of v12 with no API, option, or markup changes — but it raises the browser baseline to Chrome/Edge 110+, Safari 16.4+ (iOS 16.4+) and Firefox 110+. Consumers that still support older browsers should stay on the previous release.
