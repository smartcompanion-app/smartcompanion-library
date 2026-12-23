import { expect, test, describe, beforeEach } from 'vitest';
import { MemoryStorage } from '../../../src/storage';
import { Asset, AssetService, MapService } from '../../../src/domain';

const asset: Asset = { id: 'map', filename: 'map-1.pmtiles', externalUrl: 'https://example.org/assets/map-1.pmtiles' };
const map = { asset: 'map', bounds: { north: 2, south: 1, east: 4, west: 3 }, attribution: '© basemap.at' };

describe('test map service', () => {
  let memoryStorage = new MemoryStorage();
  let service: MapService;

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    const assetService = new AssetService(memoryStorage, async (a: Asset) => ({ webUrl: `local://${a.filename}`, fileUrl: `file://${a.filename}` }));
    service = new MapService(memoryStorage, assetService);
  });

  test('has no map without one in storage', async () => {
    expect(service.hasMap()).toBe(false);
    expect(await service.getMap()).toBeNull();
  });

  test('has no map if its asset is missing', async () => {
    memoryStorage.set('map', map);
    expect(service.hasMap()).toBe(false);
    expect(await service.getMap()).toBeNull();
  });

  test('returns the map with its asset and local urls resolved', async () => {
    memoryStorage.set('map', map);
    memoryStorage.set('asset-map', asset);

    expect(service.hasMap()).toBe(true);
    expect(await service.getMap()).toEqual({
      ...map,
      asset: { ...asset, internalWebUrl: 'local://map-1.pmtiles', internalFileUrl: 'file://map-1.pmtiles' },
    });
  });

  test('leaves the stored map unchanged', async () => {
    memoryStorage.set('map', map);
    memoryStorage.set('asset-map', asset);
    await service.getMap();
    expect(memoryStorage.get('map')).toEqual(map);
  });

  describe('with a style', () => {
    const style: Asset = { id: 'map-style', filename: 'map-style-1.json', externalUrl: 'https://example.org/assets/map/style.json' };
    const font: Asset = { id: 'map-font', filename: 'map-font-1.pbf', externalUrl: 'https://example.org/assets/map/fonts/Noto Sans Regular/0-255.pbf' };
    const local = (a: Asset) => ({ ...a, internalWebUrl: `local://${a.filename}`, internalFileUrl: `file://${a.filename}` });

    beforeEach(() => {
      memoryStorage.set('asset-map', asset);
      memoryStorage.set('asset-map-style', style);
      memoryStorage.set('asset-map-font', font);
    });

    test('resolves the style and its files', async () => {
      memoryStorage.set('map', { ...map, style: 'map-style', styleFiles: ['map-font'] });

      expect(await service.getMap()).toEqual({ ...map, asset: local(asset), style: local(style), styleFiles: [local(font)] });
    });

    test('leaves out a style and style files whose assets are missing', async () => {
      memoryStorage.set('map', { ...map, style: 'gone', styleFiles: ['map-font', 'gone-too'] });

      const resolved = await service.getMap();
      expect(resolved).not.toHaveProperty('style');
      expect(resolved?.styleFiles).toEqual([local(font)]);
    });

    test('has neither without a style in the data', async () => {
      memoryStorage.set('map', map);

      const resolved = await service.getMap();
      expect(resolved).not.toHaveProperty('style');
      expect(resolved).not.toHaveProperty('styleFiles');
    });
  });
});
