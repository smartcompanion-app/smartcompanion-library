/**
 * The translation keys the pages of this library look up. Apps must provide
 * texts for these keys in their server data; keys an app uses in its own
 * components go through the ServiceFacade, which accepts any string.
 */
export type TranslationKey =
  'no-internet' | 'try-again' | 'enter-pin' | 'pin-error' | 'menu-selection' | 'menu-overview' | 'start-tour' | 'station-list' | 'view' | 'menu-map' | LabelKey;

/**
 * The names screen readers announce for buttons that show only an icon. Each
 * has an English text the library uses when the data has none (`LABELS` in
 * utils/label-utils.ts).
 */
export type LabelKey =
  | 'label-menu'
  | 'label-previous'
  | 'label-next'
  | 'label-play'
  | 'label-pause'
  | 'label-position'
  | 'label-delete'
  | 'label-confirm'
  | 'label-previous-image'
  | 'label-next-image'
  | 'label-speaker'
  | 'label-earpiece'
  | 'label-description'
  | 'label-images'
  | 'label-list';

/**
 * Translation lookup as needed by pages, structurally satisfied by
 * the ServiceFacade of @smartcompanion/services.
 */
export interface Translator {
  __(key: TranslationKey): string;
}
