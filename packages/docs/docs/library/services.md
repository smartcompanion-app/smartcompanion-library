# Services

`@smartcompanion/services` assembles the domain services of [`@smartcompanion/data`](./data.md) into one `ServiceFacade`, and adds what an app needs around them: audio playback, the menu, and routing. An app wires up this one object instead of a dozen.

```bash
npm install @smartcompanion/services
```

Peer dependencies: `@smartcompanion/data` 2, `@smartcompanion/native-audio-player` 2 or 3, `@capacitor/core` 8 or 9, `@ionic/core` 9.

## The facade

```ts
import { ServiceFacade } from '@smartcompanion/services';

const facade = new ServiceFacade();
facade.registerCollectibleAudioPlayerService('My Audioguide');
facade.registerOnlineLoadService(() => fetch(DATA_URL, { cache: 'no-store' }).then(response => response.json()));
```

The constructor takes an optional `Storage` (default `BrowserStorage`) and an optional `resolveUrl` for asset URLs — see [Data](./data.md#asset-urls).

Two things must be registered; everything else is created on first use:

| Register | Choices |
| --- | --- |
| An audio player | `registerCollectibleAudioPlayerService(subtitle)` or `registerDefaultAudioPlayerService(subtitle)` |
| A load service | `registerOnlineLoadService(downloadData)` or `registerOfflineLoadService(downloadData, downloadFile, remove, save, list)` |

Using the audio player or the load service before registering one throws an error that says which call is missing.

### What it exposes

| Group | Methods |
| --- | --- |
| Domain services | `getStationService()`, `getTourService()`, `getAssetService()`, `getTextService()`, `getLanguageService()`, `getPinService()`, `getServerService()`, `getShareService()`, `getMapService()`, `getStorage()` |
| App services | `getAudioPlayerService()`, `getMenuService()`, `getRoutingService()`, `getLoadService()` |
| Language | `changeLanguage(code)`, `getLanguages()` |
| Texts | `__(key)` |
| Routing | `canLoadRoute()`, `getPendingRoute()` |

### Texts

The facade keeps the page's `lang` attribute on the chosen language, however it was chosen — restored on start, picked on the language screen, from `?language=`, or the only one the guide offers. Screen readers pick their voice by it, and browsers decide by it whether to offer a translation. Until a language is chosen, and if the chosen one is no longer offered, the page has the `lang` of the app's `index.html`. `LanguageService.addChangeListener()` reports every change, for an app that needs to follow the language too.

`__(key)` returns the text for `key` in the current language, trying the key with `-` and `_` swapped if it is not there as written. Before a language is chosen it returns the key unchanged; for a key missing from the content, the key lower-cased with its first hyphen and its first underscore each turned into a space.

### The route guard

`canLoadRoute()` is meant for `beforeEnter` on routes that need content. When the content is loaded it returns `true`. Otherwise it stores the requested route and returns `{ redirect: '/' }`; the loading page reads the stored route with `getPendingRoute()` and continues there once loading is done. That is what makes a deep link work on a fresh device.

## The audio player

`AudioPlayerService` plays a list of stations through [`@smartcompanion/native-audio-player`](https://github.com/smartcompanion-app/native-audio-player), which uses the platform's audio session in a native app and an HTML audio element in a browser.

- `start(stations)` loads the stations as the playlist — one item per audio asset, titled with the asset's or the station's title, with the station's first image as artwork and the registered subtitle underneath.
- `select(index)`, `play()`, `pause()`, `seek(position)`, `next()`, `prev()`, `stop()` control it.
- `registerUpdateListener(callback)` reports the player's states — `playing`, `paused`, `stopped`, `skipped` and `completed` — and, while it plays, a `progress` update with the position and duration of the audio.
- `setEarpiece()` and `setSpeaker()` switch the output in a native app.

**The collectible player**, `CollectibleAudioPlayerService`, additionally tracks how much of each station has been listened to. It measures the listening time from the `progress` updates and reports a `collected` update with the percentage, which the pages store through `StationService` and show as the progress ring.

The pages drive the player themselves; an app only registers it.

## The menu

`MenuService` opens, closes, enables and disables the app's `ion-menu`: `open()`, `close()`, `enable()`, `disable()`. The loading, language, PIN and error pages disable the menu; the content pages enable it again.

It talks to the `ion-menu` element itself, never to Ionic's `menuController`. A Stencil app compiles Ionic's components from source, while `import { menuController } from '@ionic/core'` resolves to Ionic's standalone build — a second controller no menu registers with. For the same reason `services` imports Ionic for its types only.

## Routing

`RoutingService` navigates between pages: `push()`, `replace()`, `back()`, `canGoBack()` and `addRouteChangeListener()`. It has a page of its own: [Routing](./routing.md).
