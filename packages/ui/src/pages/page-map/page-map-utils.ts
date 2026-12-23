import type { StyleSpecification } from 'maplibre-gl';
import type { Asset, MapBounds } from '@smartcompanion/data';

function getBounds(mapBounds: Array<number>) {
  const south = Math.min(mapBounds[0], mapBounds[2]);
  const north = Math.max(mapBounds[0], mapBounds[2]);
  const west = Math.min(mapBounds[1], mapBounds[3]);
  const east = Math.max(mapBounds[1], mapBounds[3]);

  return [north, south, west, east];
}

export function getMapCenter(mapBounds: Array<number>): [number, number] {
  const [north, south, west, east] = getBounds(mapBounds);

  return [(west + east) / 2.0, (south + north) / 2.0];
}

export function getMapBounds(mapBounds: Array<number>): [[number, number], [number, number]] {
  const [north, south, west, east] = getBounds(mapBounds);

  return [
    [west, south],
    [east, north],
  ];
}

/**
 * The map's bounds as the `mapBounds` prop takes them: top left lat/lng, bottom right lat/lng.
 */
export function toMapBoundsArray(bounds: MapBounds): Array<number> {
  return [bounds.north, bounds.west, bounds.south, bounds.east];
}

function getRasterStyle(source: { tiles: string[] } | { url: string }, mapAttribution: string): StyleSpecification {
  return {
    layers: [
      {
        id: 'map-raster-layer',
        source: 'map-raster-source',
        type: 'raster',
      },
    ],
    sources: {
      'map-raster-source': {
        attribution: mapAttribution || undefined,
        tileSize: 256,
        type: 'raster',
        ...source,
      },
    },
    version: 8,
  };
}

export function getMapStyle(mapStyleUrl: string | null, tileUrlTemplate: string | null, mapAttribution: string): string | StyleSpecification {
  if (mapStyleUrl !== null) {
    return mapStyleUrl;
  }

  if (tileUrlTemplate === null) {
    throw new Error('PageMap requires either mapStyleUrl or tileUrlTemplate');
  }

  return getRasterStyle({ tiles: [tileUrlTemplate] }, mapAttribution);
}

/**
 * Style for a raster PMTiles archive, read through the pmtiles protocol.
 */
export function getMapArchiveStyle(mapArchiveUrl: string, mapAttribution: string): StyleSpecification {
  return getRasterStyle({ url: `pmtiles://${mapArchiveUrl}` }, mapAttribution);
}

/** A style that draws nothing, for a map whose style cannot be read: the stations still show */
export const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };

const absolute = (url: string, base: string) => new URL(url, base).href;

/**
 * The style of the data, made ready to draw the map: every `pmtiles://` source
 * reads the archive at `archiveUrl`, and glyphs and sprite given relative to the
 * style are resolved against `styleUrl`, the style's external url, so that
 * getStyleFileRequest() can send them to the files on the device.
 */
export function prepareMapStyle(style: StyleSpecification, archiveUrl: string, styleUrl: string): StyleSpecification {
  const sources = Object.fromEntries(
    Object.entries(style.sources ?? {}).map(([id, source]) => [
      id,
      'url' in source && typeof source.url === 'string' && source.url.startsWith('pmtiles://') ? { ...source, url: `pmtiles://${archiveUrl}` } : source,
    ]),
  ) as StyleSpecification['sources'];

  const glyphs = style.glyphs === undefined ? undefined : absolute(style.glyphs, styleUrl).replace(/%7B(fontstack|range)%7D/g, '{$1}');
  const sprite =
    style.sprite === undefined
      ? undefined
      : typeof style.sprite === 'string'
        ? absolute(style.sprite, styleUrl)
        : style.sprite.map(entry => ({ ...entry, url: absolute(entry.url, styleUrl) }));

  return { ...style, sources, ...(glyphs === undefined ? {} : { glyphs }), ...(sprite === undefined ? {} : { sprite }) };
}

/**
 * maplibre's `transformRequest` for the files of a style: a request for a file's
 * external url goes to the file on the device, once it was downloaded. Any
 * other request is left as it is. Relative urls are taken relative to `base`,
 * the page.
 */
export function getStyleFileRequest(files: Asset[], base: string): (url: string) => { url: string } | undefined {
  const local = new Map(files.filter(file => file.internalWebUrl).map(file => [normalized(file.externalUrl, base), file.internalWebUrl as string]));

  return url => {
    const internalWebUrl = local.get(normalized(url, base));
    return internalWebUrl === undefined ? undefined : { url: internalWebUrl };
  };
}

// one spelling per url: maplibre requests `Noto%20Sans`, where the data may say `Noto Sans`
function normalized(url: string, base: string): string {
  try {
    return decodeURIComponent(new URL(url, base).href);
  } catch {
    return url;
  }
}

export function createStationMarkerElement(stationNumber: string): HTMLElement {
  const markerElement = document.createElement('div');
  markerElement.className = 'station-map-marker';

  const icon = document.createElement('sc-station-icon');
  icon.textContent = stationNumber;
  markerElement.appendChild(icon);
  return markerElement;
}
