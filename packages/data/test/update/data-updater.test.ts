import { expect, test, describe, beforeEach, vi } from 'vitest';
import { MemoryStorage } from '../../src/storage';
import { DataUpdater } from '../../src/update';

describe('test data updater', () => {

  let memoryStorage = new MemoryStorage();
  let dataUpdater = new DataUpdater(memoryStorage);

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    dataUpdater = new DataUpdater(memoryStorage);
  });

  test('check valid data object', () => {
    expect(dataUpdater.isValidDataObject(null)).toBeFalsy();
    expect(dataUpdater.isValidDataObject(undefined)).toBeFalsy();
    expect(dataUpdater.isValidDataObject([])).toBeFalsy();
    expect(dataUpdater.isValidDataObject('123')).toBeFalsy();
    expect(dataUpdater.isValidDataObject({})).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123' })).toBeFalsy();    
    expect(dataUpdater.isValidDataObject({ checksum: 123, assets: [], stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: null, stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: undefined, stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: {}, stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: '123', stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: 123, stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: { length: 1 }, stations: [], languages: [], texts: [] })).toBeFalsy();
    expect(dataUpdater.isValidDataObject({ checksum: '123', assets: [], stations: [], languages: [], texts: [] })).toBeTruthy();
  });

  test('update should be required if checksums are different', () => {
    memoryStorage.set('checksum', '123');
    expect(dataUpdater.requiresUpdate({ checksum: '234' })).toBeTruthy();
  });

  test('update should be required if checksums is unset', () => {
    expect(dataUpdater.requiresUpdate({ checksum: '234' })).toBeTruthy();
  });

  test('no update should be required if checksums are equal', () => {
    memoryStorage.set('checksum', '123');
    expect(dataUpdater.requiresUpdate({ checksum: '123' })).toBeFalsy();
  });

  test('updaters should be loaded based on keys in the data and availability of Updater', async () => {
    class MockUpdater {
      update = vi.fn();
    }
    const mockAssetUpdater = new MockUpdater();
    const mockLanguageUpdater = new MockUpdater();
    const mockStationUpdater = new MockUpdater();
    const mockTextUpdater = new MockUpdater();
    const mockTourUpdater = new MockUpdater();

    dataUpdater.registerUpdater('assets', mockAssetUpdater);
    dataUpdater.registerUpdater('stations', mockStationUpdater);
    dataUpdater.registerUpdater('texts', mockTextUpdater);
    dataUpdater.registerUpdater('languages', mockLanguageUpdater);
    dataUpdater.registerUpdater('tours', mockTourUpdater);

    const data = {
      checksum: '123',
      assets: [{ id: '1', name: 'Asset 1' }],
      stations: [{ id: '1', name: 'Station 1' }],
      texts: [{ id: '1', content: 'Text 1' }],
      languages: [{ id: '1', name: 'Language 1' }]      
    };

    await dataUpdater.update(data);

    expect(mockTourUpdater.update).toHaveBeenCalledWith([]);
    expect(mockStationUpdater.update).toHaveBeenCalled();
    expect(mockAssetUpdater.update).toHaveBeenCalled();
    expect(mockLanguageUpdater.update).toHaveBeenCalled();
    expect(mockTextUpdater.update).toHaveBeenCalled();
  });

  test('stations and tours deleted on the server are removed from the storage', async () => {
    const station = { id: 's1', title: 'Station', language: 'de', images: [], audios: [] };
    const tour = { id: 't1', title: 'Tour', language: 'de', default: true, images: [], stations: ['s1'] };
    const languages = [{ language: 'de', title: 'Deutsch' }];

    await dataUpdater.update({ checksum: '1', assets: [], stations: [station], tours: [tour], languages, texts: [] });
    await dataUpdater.update({ checksum: '2', assets: [], stations: [], languages, texts: [] });

    expect(memoryStorage.has('stations-de')).toBe(false);
    expect(memoryStorage.has('station-de-s1')).toBe(false);
    expect(memoryStorage.has('tours-de')).toBe(false);
    expect(memoryStorage.has('tour-de-t1')).toBe(false);
    expect(memoryStorage.has('tour-de-default-id')).toBe(false);
  });

  test('the map is stored and removed once the data has none', async () => {
    const languages = [{ language: 'de', title: 'Deutsch' }];
    const map = { asset: 'map', bounds: { north: 2, south: 1, east: 4, west: 3 } };

    await dataUpdater.update({ checksum: '1', assets: [], stations: [], languages, texts: [], map });
    expect(memoryStorage.get('map')).toEqual(map);

    await dataUpdater.update({ checksum: '2', assets: [], stations: [], languages, texts: [] });
    expect(memoryStorage.has('map')).toBe(false);
  });

  test('a map left out is passed to its updater as null', async () => {
    const mapUpdater = { update: vi.fn() };
    dataUpdater.registerUpdater('map', mapUpdater);

    await dataUpdater.update({ checksum: '1', assets: [], stations: [], languages: [], texts: [] });

    expect(mapUpdater.update).toHaveBeenCalledWith(null);
  });

  test('stations of a removed language are removed', async () => {
    const stationDe = { id: 's1', title: 'Station', language: 'de', images: [], audios: [] };
    const stationEn = { id: 's1', title: 'Station', language: 'en', images: [], audios: [] };

    await dataUpdater.update({ checksum: '1', assets: [], stations: [stationDe, stationEn], languages: [{ language: 'de', title: 'Deutsch' }, { language: 'en', title: 'English' }], texts: [] });
    await dataUpdater.update({ checksum: '2', assets: [], stations: [stationEn], languages: [{ language: 'en', title: 'English' }], texts: [] });

    expect(memoryStorage.has('stations-de')).toBe(false);
    expect(memoryStorage.has('station-de-s1')).toBe(false);
    expect(memoryStorage.get('stations-en')).toEqual([stationEn]);
  });

  test('update should handle invalid data gracefully', async () => {
    await dataUpdater.update(null);
    await dataUpdater.update({});
    await dataUpdater.update(undefined);
    await dataUpdater.update([]);
    await dataUpdater.update('123');
  });
});
