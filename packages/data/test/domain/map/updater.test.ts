import { expect, test, describe, beforeEach, vi, afterEach } from 'vitest';
import { MemoryStorage } from '../../../src/storage';
import { MapUpdater } from '../../../src/domain';

const map = {
  asset: 'map',
  bounds: { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 },
  minZoom: 17,
  maxZoom: 18,
  attribution: '© basemap.at',
};

describe('test map updater', () => {
  let memoryStorage = new MemoryStorage();
  let updater = new MapUpdater(memoryStorage);

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    updater = new MapUpdater(memoryStorage);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('map should be added to storage', async () => {
    await updater.update(map);
    expect(memoryStorage.get('map')).toEqual(map);
  });

  test('map without zoom levels and attribution is valid', async () => {
    const minimal = { asset: 'map', bounds: map.bounds };
    await updater.update(minimal);
    expect(memoryStorage.get('map')).toEqual(minimal);
  });

  test('map with a style and style files should be added to storage', async () => {
    const styled = { ...map, style: 'map-style', styleFiles: ['map-font', 'map-sprite'] };
    await updater.update(styled);
    expect(memoryStorage.get('map')).toEqual(styled);
  });

  test('a missing map removes the stored one', async () => {
    await updater.update(map);
    await updater.update(null);
    expect(memoryStorage.has('map')).toBe(false);
    expect(console.warn).not.toHaveBeenCalled();
  });

  test.each([
    ['an array', []],
    ['a string', 'map'],
    ['no asset', { bounds: map.bounds }],
    ['a numeric asset', { asset: 1, bounds: map.bounds }],
    ['no bounds', { asset: 'map' }],
    ['bounds as an array', { asset: 'map', bounds: [47.58308, 12.166456, 47.578141, 12.171476] }],
    ['bounds without west', { asset: 'map', bounds: { north: 1, south: 0, east: 1 } }],
    ['a bound as a string', { asset: 'map', bounds: { ...map.bounds, west: '12.1' } }],
    ['a zoom level as a string', { ...map, maxZoom: '18' }],
    ['a numeric attribution', { ...map, attribution: 1 }],
    ['a style as an object', { ...map, style: { id: 'map-style' } }],
    ['style files as a string', { ...map, styleFiles: 'map-font' }],
    ['a numeric style file', { ...map, styleFiles: ['map-font', 2] }],
  ])('invalid map with %s is ignored and removes the stored one', async (_, invalid) => {
    await updater.update(map);
    await updater.update(invalid);
    expect(memoryStorage.has('map')).toBe(false);
    expect(console.warn).toHaveBeenCalled();
  });
});
