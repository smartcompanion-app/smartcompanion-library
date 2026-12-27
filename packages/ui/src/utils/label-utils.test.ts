import { describe, expect, it } from 'vitest';
import { label, LABELS } from './label-utils';

describe('label', () => {
  it('takes the text of the data', () => {
    expect(label({ __: () => 'Abspielen' }, 'label-play')).toBe('Abspielen');
  });

  it('falls back to English without a facade or a translator', () => {
    expect(label(undefined, 'label-play')).toBe('Play');
    expect(label({}, 'label-play')).toBe('Play');
  });

  it('falls back to English for a missing text', () => {
    // the ServiceFacade before a language is chosen
    expect(label({ __: key => key }, 'label-previous-image')).toBe('Previous image');
    // TextService for a key the data does not have
    expect(label({ __: () => 'label previous-image' }, 'label-previous-image')).toBe('Previous image');
    expect(label({ __: () => '' }, 'label-menu')).toBe('Menu');
  });

  it('has an English text for every key', () => {
    expect(Object.values(LABELS).every(text => text.length > 0)).toBe(true);
  });
});
