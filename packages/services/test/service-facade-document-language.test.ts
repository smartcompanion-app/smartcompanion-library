import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MemoryStorage } from '@smartcompanion/data';
import { ServiceFacade } from '../src/service-facade';

const getData = (languages: string[]) => ({
  checksum: languages.join(),
  assets: [],
  stations: languages.map(language => ({ id: 's1', title: language, language, images: [], audios: [] })),
  tours: languages.map(language => ({ id: 't1', title: language, language, default: true, images: [], stations: ['s1'] })),
  languages: languages.map(language => ({ language, title: language })),
  texts: [],
});

describe("the page's lang follows the chosen language", () => {
  let storage: MemoryStorage;
  // index.html says lang="en"
  let root: { lang: string };

  // A new facade on the same storage is what a start of the app creates
  const startApp = (languages: string[]) => {
    const facade = new ServiceFacade(storage);
    facade.registerOnlineLoadService(async () => getData(languages));
    return facade;
  };

  beforeEach(() => {
    storage = new MemoryStorage();
    root = { lang: 'en' };
    vi.stubGlobal('document', { documentElement: root });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('keeps the lang of index.html while no language is chosen', async () => {
    const facade = startApp(['en', 'it']);
    expect(await facade.getLoadService().load()).toBe('language');
    expect(root.lang).toBe('en');
  });

  test('when the visitor chooses a language', async () => {
    const facade = startApp(['en', 'it']);
    await facade.getLoadService().load();

    facade.changeLanguage('it');
    expect(root.lang).toBe('it');

    facade.changeLanguage('en');
    expect(root.lang).toBe('en');
  });

  test('when the app starts again with the language chosen before', async () => {
    const before = startApp(['en', 'it']);
    await before.getLoadService().load();
    before.changeLanguage('it');
    root.lang = 'en'; // a new page load, from index.html

    const facade = startApp(['en', 'it']);
    facade.__('menu-overview'); // the app's first text, on start
    expect(root.lang).toBe('it');
  });

  test('when the guide has only one language', async () => {
    const facade = startApp(['it']);
    expect(await facade.getLoadService().load()).toBe('home');
    expect(root.lang).toBe('it');
  });

  test('when the language comes from the URL', async () => {
    vi.stubGlobal('location', { search: '?language=it' });
    const facade = startApp(['en', 'it']);
    expect(await facade.getLoadService().load()).toBe('home');
    expect(root.lang).toBe('it');
  });

  test('back to the lang of index.html when the chosen language is no longer offered', async () => {
    const before = startApp(['en', 'it']);
    await before.getLoadService().load();
    before.changeLanguage('it');
    root.lang = 'en';

    const facade = startApp(['de', 'fr']);
    facade.getLanguageService();
    expect(root.lang).toBe('it');

    expect(await facade.getLoadService().load()).toBe('language');
    expect(root.lang).toBe('en');
  });
});
