import { Storage } from '../../storage/index.js';
import { Updater } from '../../update/updater.js';
import { GuideMap } from './guide-map.js';

export class MapUpdater implements Updater {
  protected storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  /**
   * Stores the map; data without a valid map removes the stored one.
   */
  async update(data: unknown) {
    if (isGuideMap(data)) {
      this.storage.set('map', data);
    } else {
      if (data !== null && data !== undefined) {
        console.warn('map ignored, it needs an asset id and bounds with north, south, east and west; a style and style files are asset ids', data);
      }
      this.storage.unset('map');
    }
  }
}

function isGuideMap(data: unknown): data is GuideMap {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return false;
  }

  const map = data as Record<string, unknown>;
  const bounds = map['bounds'] as Record<string, unknown> | null | undefined;

  return (
    typeof map['asset'] === 'string' &&
    typeof bounds === 'object' &&
    bounds !== null &&
    ['north', 'south', 'east', 'west'].every(key => Number.isFinite(bounds[key])) &&
    ['minZoom', 'maxZoom'].every(key => map[key] === undefined || Number.isFinite(map[key])) &&
    (map['attribution'] === undefined || typeof map['attribution'] === 'string') &&
    (map['style'] === undefined || typeof map['style'] === 'string') &&
    (map['styleFiles'] === undefined || (Array.isArray(map['styleFiles']) && map['styleFiles'].every(file => typeof file === 'string')))
  );
}
