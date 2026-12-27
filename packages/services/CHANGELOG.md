# @smartcompanion/services

## 2.6.0

No changes in this release.

## 2.5.0

### Minor Changes

- [#180](https://github.com/smartcompanion-app/smartcompanion-library/pull/180) [`b6873de`](https://github.com/smartcompanion-app/smartcompanion-library/commit/b6873deb0b403cd170e4cf3f27ddf58e0c2a5acb) Thanks [@stefanhuber](https://github.com/stefanhuber)! - The data can hold the guide's map, and `sc-page-map` shows it, offline too. The new optional `map` refers to a PMTiles archive listed in `assets`, with the bounds, zoom levels and attribution of the map. A raster archive is drawn as it is; a vector archive with the MapLibre style the data names in `style`, whose fonts and icons are assets listed in `styleFiles`. Being an asset, the archive is downloaded with the other files by the offline load service, and removed once the data no longer lists it.
  
  - `data`: `GuideMap`, `ResolvedGuideMap`, `MapUpdater` and `MapService`. `DataUpdater` stores the map and removes it when the data has none.
  - `services`: `ServiceFacade.getMapService()`.
  - `ui`: without `mapStyleUrl` or `tileUrlTemplate`, `sc-page-map` shows the map of the data, read with range requests. Where a response holds the whole file instead (a service worker without a range plugin, a file server without range support), it reads the file once. The style of a vector map reads the archive through its `pmtiles://` sources, and its fonts and icons from the device once downloaded; the library ships no style, fonts or icons of its own. Routes that pass map props keep working as before. New dependency: `pmtiles`, pinned to an exact version.
  
  An app built with an earlier version downloads the archive without showing it: ship the app update before adding a map to its data. An app that lists its downloaded files itself has to list `.pmtiles` files, and for a vector map `.json` and `.pbf` files, or it downloads them on every start.

## 2.4.0

### Minor Changes

- [#178](https://github.com/smartcompanion-app/smartcompanion-library/pull/178) [`752c129`](https://github.com/smartcompanion-app/smartcompanion-library/commit/752c129ad20e971398d202c17b05c590aeffecfc) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Accept `@smartcompanion/native-audio-player` 3: the peer range is now `^2.0.0 || ^3.0.0`. Its JavaScript API is unchanged; 3.x is the plugin for Capacitor 9, while apps on Capacitor 8 stay on 2.x.

## 2.3.0

### Minor Changes

- [#175](https://github.com/smartcompanion-app/smartcompanion-library/pull/175) [`f8c6f7c`](https://github.com/smartcompanion-app/smartcompanion-library/commit/f8c6f7c5d19169e06d399dc9c784b5694dea97b9) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Accept Capacitor 9: the peer range on `@capacitor/core` is now `^8.3.1 || ^9.0.0`, so an app can move to Capacitor 9 without a peer conflict. Apps on Capacitor 8 need no change.

## 2.2.0

### Minor Changes

- [#158](https://github.com/smartcompanion-app/smartcompanion-library/pull/158) [`bbf4b71`](https://github.com/smartcompanion-app/smartcompanion-library/commit/bbf4b7135550e4e3eb11f33f6976aa8dbbe9c506) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Require Node 22 or newer (`engines.node: >=22`). Node 20 reached its end of life in April 2026. The packages are tested on Node 22, 24 and 26.

## 2.1.1

No changes in this release.

## 2.1.0

### Minor Changes

- [#148](https://github.com/smartcompanion-app/smartcompanion-library/pull/148) [`105fd03`](https://github.com/smartcompanion-app/smartcompanion-library/commit/105fd030faddf1d9f395b8f0a8a13b74d264fc7b) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Require `@smartcompanion/native-audio-player` 2. It renames the `skip` state to `skipped` and reports `stop()` as `stopped` instead of `paused`. `AudioPlayerService` follows the new names, and types `AudioPlayerUpdate.state` as the player's states, so a renamed state no longer goes unnoticed.
  
  The player's `progress` event replaces polling the position. `registerUpdateListener()` reports it as a `progress` update with `position` and `duration`. The audio pages take their slider from it instead of asking every 800 ms, and `CollectibleAudioPlayerService` measures listening time from it instead of from `getPosition()`. A stop no longer carries listening time over into the next start.
  
  A completed audio stays rewound on `sc-page-station` and `sc-page-multi-audio-station`. Their default rewound it again with a seek, which resumes playback, so the audio started over.
  
  `registerUpdateListener()` replaces the listeners of an earlier registration, so a page that handed the player to the next one no longer leaves its listeners running, and `CollectibleAudioPlayerService` no longer counts the jump back to the start of a completed audio as listening time.

### Patch Changes

- [#150](https://github.com/smartcompanion-app/smartcompanion-library/pull/150) [`3a9f7dc`](https://github.com/smartcompanion-app/smartcompanion-library/commit/3a9f7dccb861f09333cfa342fb162c25ca9dbafc) Thanks [@stefanhuber](https://github.com/stefanhuber)! - `AudioPlayerService` passes an empty `audioUri`/`imageUri` for an audio or station without a file, instead of leaving it out. The Android player reads every uri as required, so a station without an image dropped its audios and every audio after it from the player.
  
  `CollectibleAudioPlayerService` no longer throws when a progress arrives after `unregisterUpdateListener()`. `RoutingService` reports a missing `ion-router` by name.

## 2.0.1

### Patch Changes

- [#133](https://github.com/smartcompanion-app/smartcompanion-library/pull/133) [`c010bde`](https://github.com/smartcompanion-app/smartcompanion-library/commit/c010bde3436ea17eff9178c41f2bbebf12308332) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Require `@smartcompanion/native-audio-player` 1.0.2 or later. On the web, its `stop()` rejected with "Cannot read properties of undefined (reading 'id')" when it found an audio element but had no current item, which a page left while its player was starting could surface as an unhandled rejection.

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

- Updated dependencies []:
  - @smartcompanion/data@2.0.0

## 1.0.2

## 1.0.1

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

- [#88](https://github.com/smartcompanion-app/smartcompanion-library/pull/88) [`9c5e4d4`](https://github.com/smartcompanion-app/smartcompanion-library/commit/9c5e4d409e3a3a9c9ed27841e30d53bd5876874c) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Move to `@smartcompanion/native-audio-player` 1.0, its first stable release.
  The peer range is now `^1.0.0`; 0.5.x is no longer accepted, so an app has to
  upgrade the plugin alongside this package.

  The plugin renamed its player event from `update` to `audioPlayerChange`, and
  `AudioPlayerService` follows. The payload is unchanged — the same `state` of
  `playing`, `paused`, `skip` or `completed`, and the same `id` — so
  `registerUpdateListener` still reports exactly what it did before, and nothing
  in this package's own API changes.

  Three behaviour changes come from the plugin itself and are worth knowing
  about, since an app sees them without calling anything:

  - **iOS now starts on the speaker** rather than the earpiece, matching Android.
    An app that relied on the earpiece default has to call `setEarpiece()` after
    `start()` to keep it.
  - **Playback stopped by the system** — an incoming call, Siri, or another app
    taking the audio — is now reported as `paused`. Previously it stopped
    silently, leaving an app's own UI showing the wrong control.
  - **`getPosition()` and `getDuration()` report fractional seconds** on every
    platform, rather than truncating to whole seconds on iOS and Android. Both
    still return a `number`, and `formatSeconds` in `@smartcompanion/ui` already
    truncates, so displayed times are unaffected; a progress bar simply moves
    smoothly on the two platforms where it previously stepped.

### Patch Changes

- [#84](https://github.com/smartcompanion-app/smartcompanion-library/pull/84) [`69d718a`](https://github.com/smartcompanion-app/smartcompanion-library/commit/69d718a81cad89a98440673b2193e2c5b2b36e77) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Document an API removal that shipped undocumented in 0.10.0.

  [#63](https://github.com/smartcompanion-app/smartcompanion-library/pull/63) removed `ServiceLocator` from `@smartcompanion/data` and `ServiceFacade.registerDefaultServices()` from `@smartcompanion/services`, replacing the service-locator indirection with direct accessors on the facade and narrow role contracts (`StationListFacade` and friends) on the UI pages. It went out in 0.10.0 without a changeset, so the changelog for that release does not mention it — code calling `registerDefaultServices()` fails on upgrade with nothing to explain why. Nothing changes in this release; this entry exists so the removal is on the record.

  To migrate from 0.9.x:

  - Delete the `registerDefaultServices()` call. The domain services, routing and menu are available directly from the facade — `getStationService()`, `getRoutingService()`, `getMenuService()` and the rest — with no registration step.
  - If you passed a custom `resolveUrl` to it, pass it as the second constructor argument instead: `new ServiceFacade(storage, resolveUrl)`. The signature and the default are unchanged.
  - Registering an audio player and a load service is still required, and still works exactly as before.
  - Imports of `ServiceLocator` from `@smartcompanion/data` need removing. UI page components now declare the narrow contract they need rather than taking a locator.

## 0.10.0

### Minor Changes

- [#64](https://github.com/smartcompanion-app/smartcompanion-library/pull/64) [`1308858`](https://github.com/smartcompanion-app/smartcompanion-library/commit/13088588a7c9602fc82690ab9148aec566146b05) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Publish valid ES modules. Both packages emitted ESM under `main: dist/index.js` without declaring `"type": "module"`, and used extensionless directory specifiers (`export * from './domain'`) that Node's ESM resolver cannot follow — so neither package could be loaded by Node at all, in either module system, and only bundlers with legacy resolution coped.

  They are now ESM-only: `"type": "module"`, `module`/`moduleResolution` set to `nodenext`, an `exports` map, and explicit extensions on every relative import. `import` works from Node and from bundlers; `require()` of these packages is not supported.

### Patch Changes

- [#64](https://github.com/smartcompanion-app/smartcompanion-library/pull/64) [`1308858`](https://github.com/smartcompanion-app/smartcompanion-library/commit/13088588a7c9602fc82690ab9148aec566146b05) Thanks [@stefanhuber](https://github.com/stefanhuber)! - Declare `engines.node: >=20` and `publishConfig.access` on all three packages, and correct the repository URL to the `git+https://` form npm expects. The `@smartcompanion/data` peer range in `services` and `ui` is now a `>=0.9.0` floor rather than a caret, so lockstep releases bump as minors instead of escalating to majors.

- [#71](https://github.com/smartcompanion-app/smartcompanion-library/pull/71) [`4c7d5a8`](https://github.com/smartcompanion-app/smartcompanion-library/commit/4c7d5a84b0e4ec8b548f696b831c77c6b11d0d9f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Update the bundled swiper to v14. The station list and the image slideshow render and behave exactly as before — v14 is a TypeScript rewrite of v12 with no API, option, or markup changes — but it raises the browser baseline to Chrome/Edge 110+, Safari 16.4+ (iOS 16.4+) and Firefox 110+. Consumers that still support older browsers should stay on the previous release.
