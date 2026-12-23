import { Asset } from '../asset/asset.js';

/**
 * The area a map shows, in decimal degrees (WGS 84).
 */
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * The map of a guide: a PMTiles archive, listed in `assets`, and how to show it.
 * A raster archive is drawn as it is; a vector archive needs a style.
 */
export interface GuideMap {
  /** Id of the asset holding the PMTiles archive; resolved to the asset by MapService */
  asset: Asset | string;
  bounds: MapBounds;
  /** Lowest zoom level to allow, defaults to the archive's own */
  minZoom?: number;
  /** Highest zoom level to allow, defaults to the archive's own */
  maxZoom?: number;
  attribution?: string;
  /**
   * Id of the asset holding a MapLibre style (style.json) to draw the archive
   * with. Its `pmtiles://` source is pointed at the archive; glyphs and sprite
   * may be given relative to the style's `externalUrl`.
   */
  style?: Asset | string;
  /** Ids of the assets the style loads, its glyphs and sprite, so that they are read from the device once downloaded */
  styleFiles?: Array<Asset | string>;
}

/**
 * The map as MapService gives it: its assets resolved, so `internalWebUrl` is
 * where to read each from once downloaded.
 */
export type ResolvedGuideMap = Omit<GuideMap, 'asset' | 'style' | 'styleFiles'> & {
  asset: Asset;
  style?: Asset;
  styleFiles?: Asset[];
};
