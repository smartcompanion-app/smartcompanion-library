import { LabelKey, Translator } from '../contracts';

/** The English text of each label, used where the data has none. */
export const LABELS: Record<LabelKey, string> = {
  'label-menu': 'Menu',
  'label-previous': 'Previous',
  'label-next': 'Next',
  'label-play': 'Play',
  'label-pause': 'Pause',
  'label-position': 'Playback position',
  'label-delete': 'Delete',
  'label-confirm': 'Confirm',
  'label-previous-image': 'Previous image',
  'label-next-image': 'Next image',
  'label-speaker': 'Play through the speaker',
  'label-earpiece': 'Play through the earpiece',
  'label-description': 'Description',
  'label-images': 'Images',
  'label-list': 'List',
};

/**
 * The name a screen reader announces for an icon button: the data's text for
 * `key`, or the English one from `LABELS`.
 *
 * A missing text is not an empty answer: the ServiceFacade answers with the key
 * itself before a language is chosen, and TextService with the key lowercased,
 * its first `-` and `_` turned into spaces. Both count as missing here.
 */
export function label(facade: Partial<Translator> | undefined, key: LabelKey): string {
  const text = facade?.__?.(key);
  const missing = [undefined, '', key, key.replace('_', ' ').replace('-', ' ').toLowerCase()];
  return missing.includes(text) ? LABELS[key] : (text as string);
}

/** The labels of `sc-player-controls`, to spread onto it. */
export function playerLabels(facade: Partial<Translator> | undefined) {
  return {
    previousLabel: label(facade, 'label-previous'),
    nextLabel: label(facade, 'label-next'),
    playLabel: label(facade, 'label-play'),
    pauseLabel: label(facade, 'label-pause'),
    positionLabel: label(facade, 'label-position'),
  };
}

/** The label of the button switching the audio output: it names the output the button switches to. */
export function outputLabel(facade: Partial<Translator> | undefined, earpiece: boolean): string {
  return earpiece ? label(facade, 'label-speaker') : label(facade, 'label-earpiece');
}
