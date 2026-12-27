import { beforeEach, describe, expect, test } from 'vitest';
import { MemoryStorage } from '../../../src/storage';
import { LanguageService } from '../../../src/domain';

describe('language change listener', () => {
  let storage: MemoryStorage;
  let changes: string[];

  const service = () => {
    const languageService = new LanguageService(storage);
    languageService.addChangeListener(language => changes.push(language));
    return languageService;
  };

  beforeEach(() => {
    storage = new MemoryStorage();
    storage.set('languages', [
      { title: 'English', language: 'en' },
      { title: 'Italiano', language: 'it' },
    ]);
    changes = [];
  });

  test('is called with the language that is set', () => {
    service().changeLanguage('it');
    expect(changes).toEqual(['it']);
  });

  test('is not called for a language the data does not offer', () => {
    service().changeLanguage('fr');
    expect(changes).toEqual([]);
  });

  test('is called with an empty language when the language is unset', () => {
    storage.set('language', 'it');
    const languageService = service();

    storage.set('languages', [{ title: 'English', language: 'en' }]);
    languageService.unsetUnavailableLanguage();

    expect(changes).toEqual(['']);
  });

  test('is not called for the language restored from storage', () => {
    storage.set('language', 'it');
    const languageService = service();

    expect(changes).toEqual([]);
    expect(languageService.getCurrentLanguage()).toBe('it');
  });
});
