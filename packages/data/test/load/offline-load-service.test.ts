import { describe, test, beforeEach, expect, vi, Mock, Mocked } from 'vitest';
import { OfflineLoadService } from '../../src/load/offline-load-service';
import { MemoryStorage } from '../../src/storage';
import { AssetService, Asset, LanguageService, PinService } from '../../src/domain';
import { DataUpdater, Updater } from '../../src/update';

describe('offline load service', () => {
  let downloadDataFn: Mock<() => Promise<any>>;
  let downloadFileFn: Mock<(url: string) => Promise<string>>;
  let removeFn: Mock<(filename: string) => Promise<void>>;
  let saveFn: Mock<(filename: string, data: any) => Promise<void>>;
  let listFn: Mock<() => Promise<string[]>>;
  let progressFn: Mock;
  let memoryStorage: MemoryStorage;
  let dataUpdater: Mocked<Updater>;

  beforeEach(() => {
    downloadDataFn = vi.fn();
    downloadFileFn = vi.fn();
    removeFn = vi.fn();
    saveFn = vi.fn();
    listFn = vi.fn();
    progressFn = vi.fn();
    memoryStorage = new MemoryStorage();

    // Mock Updater
    dataUpdater = {
      update: vi.fn(),
    };
  });

  // Create services after each test has prepared the storage,
  // since LanguageService picks up a stored language in its constructor.
  // Returns the collaborators instead of assigning shared state, so a test
  // that forgets to call this has nothing to reference.
  const createOfflineLoadService = () => {
    const languageService = new LanguageService(memoryStorage);
    const pinService = new PinService(memoryStorage);
    const assetService = new AssetService(memoryStorage, async (asset: Asset) => ({ webUrl: asset.externalUrl, fileUrl: asset.externalUrl }));

    const offlineLoadService = new OfflineLoadService(
      downloadDataFn,
      downloadFileFn,
      removeFn,
      saveFn,
      listFn,
      dataUpdater,
      memoryStorage,
      languageService,
      pinService,
      assetService
    );

    offlineLoadService.setProgressListener(progressFn);

    return { offlineLoadService, languageService, pinService, assetService };
  };

  test('should result in "error" when data download fails and memory is empty', async () => {
    const { offlineLoadService } = createOfflineLoadService();
    downloadDataFn.mockImplementationOnce(() => { throw new Error("random error, whatever") });
    const result = await offlineLoadService.load();
    expect(downloadDataFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual('error');
  });

  test('should load data and return "language" if more than one language is available', async () => {
    const { offlineLoadService, languageService } = createOfflineLoadService();
    downloadDataFn.mockResolvedValue({ example: 'data' });
    vi.spyOn(languageService, 'getLanguages').mockReturnValue([
      { language: 'en', title: 'English' }, { language: 'de', title: 'Deutsch' }
    ]);
    const result = await offlineLoadService.load();
    expect(result).toBe('language');
    expect(dataUpdater.update).toHaveBeenCalledWith({ example: 'data' });
  });

  test('should load data and return "home" if only one language is available', async () => {
    const { offlineLoadService, languageService, assetService } = createOfflineLoadService();
    downloadDataFn.mockResolvedValue({ example: 'data' });
    listFn.mockResolvedValue([]);
    vi.spyOn(languageService, 'getLanguages').mockReturnValue([{ language: 'en', title: 'English' }]);
    vi.spyOn(assetService, 'getUnresolvedAssets').mockReturnValue([]);
    const result = await offlineLoadService.load();
    expect(result).toBe('home');
    expect(memoryStorage.get('language')).toBe('en');
    expect(dataUpdater.update).toHaveBeenCalledWith({ example: 'data' });
  });

  test('should result in "language" when data downloads and memory is empty', async () => {
    const { offlineLoadService } = createOfflineLoadService();
    downloadDataFn.mockImplementationOnce(async () => ({ 'random': 'data', 'checksum': 'something' }));
    const result = await offlineLoadService.load();
    expect(downloadDataFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual('language');
  });

  test('should result in "home" when data download fails and data/files for language exists', async () => {
    memoryStorage.set('files-loaded', 'de');
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    const { offlineLoadService } = createOfflineLoadService();

    downloadDataFn.mockImplementationOnce(() => { throw new Error("random error, whatever") });

    const result = await offlineLoadService.load();
    expect(downloadDataFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual('home');
  });

  test('should wait for the data update before selecting a language', async () => {
    const { offlineLoadService, assetService } = createOfflineLoadService();
    downloadDataFn.mockResolvedValue({ example: 'data' });
    listFn.mockResolvedValue([]);
    vi.spyOn(assetService, 'getUnresolvedAssets').mockReturnValue([]);
    dataUpdater.update.mockImplementation(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      memoryStorage.set('languages', [{ language: 'en', title: 'English' }]);
    });
    const result = await offlineLoadService.load();
    expect(result).toBe('home');
    expect(memoryStorage.get('language')).toBe('en');
    expect(memoryStorage.get('files-loaded')).toBe('en');
  });

  test('should result in "error" when the data update fails and memory is empty', async () => {
    const { offlineLoadService } = createOfflineLoadService();
    downloadDataFn.mockResolvedValue({ example: 'data' });
    dataUpdater.update.mockRejectedValue(new Error('Malformed data'));
    const result = await offlineLoadService.load();
    expect(result).toEqual('error');
  });

  test('should result in "home" when the data update fails and data/files for language exists', async () => {
    memoryStorage.set('files-loaded', 'de');
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    const { offlineLoadService } = createOfflineLoadService();
    downloadDataFn.mockResolvedValue({ example: 'data' });
    dataUpdater.update.mockRejectedValue(new Error('Malformed data'));
    const result = await offlineLoadService.load();
    expect(result).toEqual('home');
  });

  test('should result in "pin" when language is set, pin is required and pin is invalid', async () => {
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    memoryStorage.set('pins', ['1234']);
    const { offlineLoadService, pinService } = createOfflineLoadService();
    downloadDataFn.mockImplementationOnce(async () => ({ 'random': 'data', 'checksum': 'something' }));

    // Mock pin service to require pin and be invalid
    vi.spyOn(pinService, 'isPinValidationRequired').mockReturnValue(true);
    vi.spyOn(pinService, 'isValid').mockReturnValue(false);

    const result = await offlineLoadService.load();
    expect(downloadDataFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual('pin');
  });

  test('isLoaded should return true when language is set, files are loaded and pin is not required', () => {
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    memoryStorage.set('files-loaded', 'de');
    const { offlineLoadService, pinService } = createOfflineLoadService();
    vi.spyOn(pinService, 'isPinValidationRequired').mockReturnValue(false);
    expect(offlineLoadService.isLoaded()).toBeTruthy();
  });

  test('isLoaded should return true when language is set, files are loaded and pin is valid', () => {
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    memoryStorage.set('files-loaded', 'de');
    const { offlineLoadService, pinService } = createOfflineLoadService();
    vi.spyOn(pinService, 'isPinValidationRequired').mockReturnValue(true);
    vi.spyOn(pinService, 'isValid').mockReturnValue(true);
    expect(offlineLoadService.isLoaded()).toBeTruthy();
  });

  test('isLoaded should return false when no language is set', () => {
    const { offlineLoadService } = createOfflineLoadService();
    expect(offlineLoadService.isLoaded()).toBeFalsy();
  });

  test('isLoaded should return false when files are not loaded', () => {
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    const { offlineLoadService } = createOfflineLoadService();
    expect(offlineLoadService.isLoaded()).toBeFalsy();
  });

  test('isLoaded should return false when pin is required and not valid', () => {
    memoryStorage.set('languages', [{ title: "Deutsch", language: "de" }]);
    memoryStorage.set('language', 'de');
    memoryStorage.set('files-loaded', 'de');
    const { offlineLoadService, pinService } = createOfflineLoadService();
    vi.spyOn(pinService, 'isPinValidationRequired').mockReturnValue(true);
    vi.spyOn(pinService, 'isValid').mockReturnValue(false);
    expect(offlineLoadService.isLoaded()).toBeFalsy();
  });

  describe('when the data no longer offers the chosen language', () => {
    beforeEach(() => {
      memoryStorage.set('languages', [{ title: "English", language: "en" }, { title: "Deutsch", language: "de" }]);
      memoryStorage.set('language', 'en');
      memoryStorage.set('files-loaded', 'en');
      memoryStorage.set('assets', [
        { id: 'a-en', language: 'en', filename: 'en.mp3', externalUrl: 'https://example.org/en.mp3' },
        { id: 'a-de', language: 'de', filename: 'de.mp3', externalUrl: 'https://example.org/de.mp3' },
      ]);
      downloadDataFn.mockResolvedValue({ example: 'data' });
      downloadFileFn.mockResolvedValue('content');
      listFn.mockResolvedValue(['en.mp3']);
    });

    const updateLanguages = (...languages: string[]) =>
      dataUpdater.update.mockImplementation(async () => memoryStorage.set('languages', languages.map(language => ({ language, title: language }))));

    test('should change to the only remaining language and download its files', async () => {
      updateLanguages('de');
      const { offlineLoadService, languageService } = createOfflineLoadService();

      expect(await offlineLoadService.load()).toBe('home');
      expect(languageService.getCurrentLanguage()).toBe('de');
      expect(downloadFileFn.mock.calls).toEqual([['https://example.org/de.mp3']]);
      expect(removeFn.mock.calls).toEqual([['en.mp3']]);
      expect(memoryStorage.get('files-loaded')).toBe('de');
      expect(offlineLoadService.isLoaded()).toBeTruthy();
    });

    test('should return "language" and leave the files alone when several remain', async () => {
      updateLanguages('de', 'fr');
      const { offlineLoadService } = createOfflineLoadService();

      expect(await offlineLoadService.load()).toBe('language');
      expect(downloadFileFn).not.toHaveBeenCalled();
      expect(removeFn).not.toHaveBeenCalled();
      expect(offlineLoadService.isLoaded()).toBeFalsy();
    });

    test('should return "error" when the files of the remaining language cannot be downloaded', async () => {
      updateLanguages('de');
      downloadFileFn.mockRejectedValue(new Error('Network error'));
      const { offlineLoadService } = createOfflineLoadService();

      expect(await offlineLoadService.load()).toBe('error');
    });

    test('should keep the chosen language when it is still offered', async () => {
      updateLanguages('en', 'fr');
      const { offlineLoadService, languageService } = createOfflineLoadService();

      expect(await offlineLoadService.load()).toBe('home');
      expect(languageService.getCurrentLanguage()).toBe('en');
    });

    test('should keep the chosen language when the data cannot be downloaded', async () => {
      downloadDataFn.mockRejectedValue(new Error('Network error'));
      const { offlineLoadService, languageService } = createOfflineLoadService();

      expect(await offlineLoadService.load()).toBe('home');
      expect(languageService.getCurrentLanguage()).toBe('en');
      expect(memoryStorage.get('language')).toBe('en');
    });
  });
  describe('with a map in the data', () => {
    const data = (checksum: string, withMap: boolean) => ({
      checksum,
      languages: [{ language: 'de', title: 'Deutsch' }],
      texts: [],
      stations: [],
      assets: [
        { id: 'i1', filename: 'i1.jpg', externalUrl: 'https://example.org/assets/i1.jpg' },
        { id: 'a1', language: 'de', filename: 'a1.mp3', externalUrl: 'https://example.org/assets/a1.mp3' },
        ...(withMap ? [{ id: 'map', filename: 'map-1.pmtiles', externalUrl: 'https://example.org/assets/map-1.pmtiles' }] : []),
      ],
      ...(withMap ? { map: { asset: 'map', bounds: { north: 2, south: 1, east: 4, west: 3 } } } : {}),
    });

    // The real updater: the map reaches the download only through the assets it stores.
    const createWithDataUpdater = () => {
      const languageService = new LanguageService(memoryStorage);
      const pinService = new PinService(memoryStorage);
      const assetService = new AssetService(memoryStorage, async (asset: Asset) => ({ webUrl: asset.externalUrl, fileUrl: asset.externalUrl }));
      return new OfflineLoadService(downloadDataFn, downloadFileFn, removeFn, saveFn, listFn, new DataUpdater(memoryStorage), memoryStorage, languageService, pinService, assetService);
    };

    beforeEach(() => {
      downloadFileFn.mockResolvedValue('content');
    });

    test('downloads the map with the other files', async () => {
      downloadDataFn.mockResolvedValue(data('1', true));
      listFn.mockResolvedValue([]);

      expect(await createWithDataUpdater().load()).toBe('home');
      expect(downloadFileFn.mock.calls.flat()).toEqual(['https://example.org/assets/i1.jpg', 'https://example.org/assets/a1.mp3', 'https://example.org/assets/map-1.pmtiles']);
      expect(saveFn).toHaveBeenCalledWith('map-1.pmtiles', 'content');
    });

    test('does not download the map again when it is on the device', async () => {
      downloadDataFn.mockResolvedValue(data('1', true));
      listFn.mockResolvedValue(['i1.jpg', 'a1.mp3', 'map-1.pmtiles']);

      expect(await createWithDataUpdater().load()).toBe('home');
      expect(downloadFileFn).not.toHaveBeenCalled();
    });

    test('removes the map file once the data has no map', async () => {
      downloadDataFn.mockResolvedValue(data('2', false));
      listFn.mockResolvedValue(['i1.jpg', 'a1.mp3', 'map-1.pmtiles']);
      memoryStorage.set('map', { asset: 'map', bounds: { north: 2, south: 1, east: 4, west: 3 } });

      expect(await createWithDataUpdater().load()).toBe('home');
      expect(removeFn.mock.calls).toEqual([['map-1.pmtiles']]);
      expect(memoryStorage.has('map')).toBe(false);
    });

    test('fails the first load when the map cannot be downloaded, like any other file', async () => {
      downloadDataFn.mockResolvedValue(data('1', true));
      listFn.mockResolvedValue(['i1.jpg', 'a1.mp3']);
      downloadFileFn.mockRejectedValue(new Error('Network error'));

      expect(await createWithDataUpdater().load()).toBe('error');
    });
  });
});
