---
'@smartcompanion/data': minor
'@smartcompanion/services': minor
'@smartcompanion/ui': minor
---

The page's `lang` follows the chosen language: the `ServiceFacade` sets `document.documentElement.lang` whenever the language is set — restored on start, chosen, from `?language=` or the only one — and returns to the `lang` of the app's `index.html` without one. `LanguageService.addChangeListener()` reports each change. Each language on `sc-page-language` carries its own `lang`.

Screen readers can name every button. Icon-only buttons get names from new optional `label-*` texts, in English where the data has none; the components take them as `*Label` properties (`sc-player-controls`, `sc-numpad`, `sc-image-slideshow`), and `sc-page-loading` as `loadingLabel`. Icons are hidden from screen readers, the loading spinner and progress bar are named, the slideshow's arrows are keyboard buttons, the multi-track page's audio list is made of buttons, the keypad entry and the PIN error are announced, and the station image list is a proper list, whose card headers are no longer buttons that do nothing. The audio pages' facades accept an optional `__()`.
