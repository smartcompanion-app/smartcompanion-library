import { AssetService } from '../asset/asset-service.js';
import { Asset } from '../asset/asset.js';
import { Storage } from '../../storage/index.js';
import { GuideMap, ResolvedGuideMap } from './guide-map.js';

export class MapService {
  protected storage: Storage;
  protected assetService: AssetService;

  constructor(storage: Storage, assetService: AssetService) {
    this.storage = storage;
    this.assetService = assetService;
  }

  hasMap(): boolean {
    return this.storage.has('map') && this.storage.has(`asset-${(this.storage.get('map') as GuideMap).asset}`);
  }

  /**
   * The map with its assets resolved, so `internalWebUrl` is where to read the
   * archive, the style and its files from. Null if the data has no map or its
   * asset is missing; a missing style or style file is left out.
   */
  async getMap(): Promise<ResolvedGuideMap | null> {
    if (!this.hasMap()) {
      return null;
    }

    const { style, styleFiles, ...map } = this.storage.get('map') as GuideMap;
    const asset = await this.assetService.getAsset(map.asset as string);
    const resolved: ResolvedGuideMap = { ...map, asset };

    if (style !== undefined) {
      const styleAsset = await this.getStoredAsset(style as string);
      if (styleAsset) {
        resolved.style = styleAsset;
      }
    }

    if (styleFiles !== undefined) {
      resolved.styleFiles = [];
      for (const id of styleFiles as string[]) {
        const file = await this.getStoredAsset(id);
        if (file) {
          resolved.styleFiles.push(file);
        }
      }
    }

    return resolved;
  }

  private async getStoredAsset(id: string): Promise<Asset | null> {
    return this.storage.has(`asset-${id}`) ? this.assetService.getAsset(id) : null;
  }
}
