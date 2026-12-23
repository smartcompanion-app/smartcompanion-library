import { render, h, describe, it, expect } from '@stencil/vitest';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { page } from 'vitest/browser';
import { MapSource, Menu, PageMapFacade, Router, StationListFacade, StationSource, TourSource } from '../../contracts';
import { ResolvedGuideMap, Station } from '@smartcompanion/data';
import { ArchiveServer, ServerMode, serveArchive, tilesCovering, writeArchive } from '../../../test/pmtiles-archive';
import { encodeVectorTile, wholeTile } from '../../../test/vector-tile';

// The map box the storybook example uses, around the same tiles.
const mapBounds = [47.58308, 12.166456, 47.578141, 12.171476];

const stations: Station[] = [
  { id: 'a', number: '1', latitude: 47.5805, longitude: 12.1685 } as Station,
  { id: 'b', number: '2', latitude: 47.5812, longitude: 12.1695 } as Station,
  // No coordinates: belongs to the tour, but cannot be placed on the map.
  { id: 'c', number: '3' } as Station,
];

const createFacade = (pushed: string[], tourStations: Station[] = stations) =>
  ({
    getMenuService: () =>
      ({
        enable: () => Promise.resolve(),
      }) as Menu,
    getStationService: () =>
      ({
        getStations: () => Promise.resolve(stations),
      }) as StationSource,
    getTourService: () =>
      ({
        getStations: (_tourId: string) => Promise.resolve(tourStations),
      }) as TourSource,
    getRoutingService: () =>
      ({
        push: (uri: string) => {
          pushed.push(uri);
          return Promise.resolve();
        },
      }) as Router,
    __: (key: string) => key,
  }) as StationListFacade;

const markers = (root: HTMLElement) => Array.from(root.querySelectorAll('.station-map-marker')) as HTMLElement[];

const renderMap = async (facade: StationListFacade, tourId?: string) => {
  const result = await render(
    <sc-page-map mapBounds={mapBounds} tileUrlTemplate="map-assets/{z}/{y}/{x}.jpeg" mapAttribution="&copy; basemap.at" facade={facade} tourId={tourId} />,
  );
  await result.waitForChanges();
  // Markers are attached once the station list resolves, one microtask after
  // componentDidLoad kicks off stationMarkers().
  await new Promise(resolve => setTimeout(resolve, 0));
  await result.waitForChanges();
  return result;
};

describe('sc-page-map', () => {
  it('initialises a real maplibre map', async () => {
    const { root } = await renderMap(createFacade([]));

    // A WebGL canvas is the thing mock-doc could never produce, and the reason
    // this page had no rendering test at all before.
    expect(root.querySelector('canvas.maplibregl-canvas')).not.toBeNull();
  });

  it('places one marker per station that has coordinates', async () => {
    const { root } = await renderMap(createFacade([]));

    const placed = markers(root);
    expect(placed).toHaveLength(2);
    expect(placed.map(marker => marker.textContent?.trim())).toEqual(['1', '2']);
  });

  it('opens the station a marker belongs to when it is clicked', async () => {
    const pushed: string[] = [];
    const { root } = await renderMap(createFacade(pushed));

    markers(root)[1].click();

    expect(pushed).toEqual(['/stations/b']);
  });

  it('keeps the tour in the route when the map is scoped to one', async () => {
    const pushed: string[] = [];
    const { root } = await renderMap(createFacade(pushed, [stations[0]]), 'tour-7');

    const placed = markers(root);
    expect(placed).toHaveLength(1);

    placed[0].click();

    expect(pushed).toEqual(['/tours/tour-7/stations/a']);
  });
});

describe('sc-page-map with the map of the data', () => {
  // one url per test: the pmtiles protocol keeps an archive per url for the page's lifetime
  let archiveUrl: string;
  let archives = 0;
  const bounds = { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 };
  // a colour no map draws on its own: where it shows, a tile was drawn
  const tileColour = [255, 0, 255];

  let archive: Uint8Array;
  let server: ArchiveServer;
  let style: HTMLStyleElement;

  beforeAll(async () => {
    const canvas = new OffscreenCanvas(256, 256);
    const context = canvas.getContext('2d')!;
    context.fillStyle = `rgb(${tileColour.join(',')})`;
    context.fillRect(0, 0, 256, 256);
    const png = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());

    // padded past the first 16 KiB pmtiles reads, so a whole file response cannot pass for a range
    archive = writeArchive(tilesCovering(bounds, 17, 18, png), bounds, { padding: 20000 }).bytes;

    // without Ionic, ion-content has no size, and a map in it no canvas to draw on
    style = document.createElement('style');
    style.textContent = 'sc-page-map ion-content, sc-page-map .map { display: block; width: 400px; height: 400px; }';
    document.head.appendChild(style);
  });

  beforeEach(() => {
    archiveUrl = `assets/test-map-${++archives}.pmtiles`;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const guideMap = (map: Partial<ResolvedGuideMap> = {}): ResolvedGuideMap => ({
    bounds,
    attribution: '&copy; test tiles',
    ...map,
    asset: { id: 'map', filename: archiveUrl.slice('assets/'.length), externalUrl: `https://example.org/${archiveUrl}`, internalWebUrl: archiveUrl },
  });

  const serve = (mode: ServerMode) => {
    server = serveArchive(archiveUrl, archive, mode, globalThis.fetch.bind(globalThis));
    vi.stubGlobal('fetch', server.fetch);
  };

  const renderDataMap = async (map: ResolvedGuideMap | null, props: Record<string, unknown> = {}, mapStations: Station[] = []) => {
    const facade: PageMapFacade = {
      ...createFacade([]),
      getStationService: () => ({ getStations: () => Promise.resolve(mapStations) }) as StationSource,
      getMapService: () => ({ getMap: () => Promise.resolve(map) }) as MapSource,
    };
    const result = await render(<sc-page-map facade={facade} {...props} />);
    await result.waitForChanges();
    return result;
  };

  /** The colour of the screen in the middle of the map, as drawn */
  const colourInMap = async (root: HTMLElement) => {
    const rect = root.querySelector('.map')!.getBoundingClientRect();
    const base64 = await page.screenshot({ save: false });
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const scale = bitmap.width / window.innerWidth;
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixel = context.getImageData(Math.round((rect.left + rect.width / 2) * scale), Math.round((rect.top + rect.height / 2) * scale), 1, 1).data;
    return [pixel[0], pixel[1], pixel[2]];
  };

  const isTileColour = (colour: number[]) => colour.every((value, i) => Math.abs(value - tileColour[i]) <= 8);

  it('draws the tiles from a server that serves ranges, reading only parts of the file', async () => {
    serve('ranges');
    const { root } = await renderDataMap(guideMap());

    await expect.poll(async () => isTileColour(await colourInMap(root))).toBe(true);
    expect(server.requests.length).toBeGreaterThan(0);
    expect(server.requests.every(request => request.range !== null)).toBe(true);
    expect(root.querySelector('.maplibregl-ctrl-attrib')?.textContent).toContain('© test tiles');
  });

  it('draws the tiles from a server or service worker that sends the whole file, reading it once', async () => {
    serve('whole-file');
    const { root } = await renderDataMap(guideMap());

    await expect.poll(async () => isTileColour(await colourInMap(root))).toBe(true);
    expect(server.requests.filter(request => request.range === null)).toHaveLength(1);
  });

  it('draws the tiles at the zoom levels of the data, past those of the archive', async () => {
    serve('ranges');
    const { root } = await renderDataMap(guideMap({ minZoom: 18, maxZoom: 19 }));

    await expect.poll(async () => isTileColour(await colourInMap(root))).toBe(true);
  });

  it('offline without the file, still shows the stations and logs why the map is blank', async () => {
    serve('offline');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    // maplibre reports the failed read as console.error(error), which render() takes
    // for an error of the component's lifecycle; the page itself is rendered
    await expect(renderDataMap(guideMap(), {}, stations)).rejects.toThrow('Failed to fetch');
    const pages = document.querySelectorAll('sc-page-map');
    const root = pages[pages.length - 1] as HTMLElement;

    await expect.poll(() => markers(root).length).toBe(2);
    expect(root.querySelector('canvas.maplibregl-canvas')).not.toBeNull();
    expect(error).toHaveBeenCalledWith('could not read the map', archiveUrl, expect.any(TypeError));
    expect(isTileColour(await colourInMap(root))).toBe(false);
  });

  it('places the stations on the map of the data', async () => {
    serve('ranges');
    const { root } = await renderDataMap(guideMap(), {}, stations);

    await expect.poll(() => markers(root).length).toBe(2);
  });

  it('keeps the props of the app before the map of the data', async () => {
    serve('ranges');
    const { root } = await renderDataMap(guideMap(), { mapBounds, tileUrlTemplate: 'map-assets/{z}/{y}/{x}.jpeg', mapAttribution: '&copy; basemap.at' });

    await expect.poll(() => root.querySelector('.maplibregl-ctrl-attrib')?.textContent).toContain('© basemap.at');
    expect(server.requests).toHaveLength(0);
  });
});

describe('sc-page-map with a vector map and its style in the data', () => {
  let maps = 0;
  const bounds = { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 };
  // the colour the style of the data gives the land: where it shows, the style drew the tiles
  const landColour = [0, 200, 255];

  let style: HTMLStyleElement;
  let archive: Uint8Array;

  // the style as a guide would publish it: glyphs relative to itself, the archive as a pmtiles source
  const styleOfData = {
    version: 8,
    glyphs: 'fonts/{fontstack}/{range}.pbf',
    sources: { basemap: { type: 'vector', url: 'pmtiles://map.pmtiles' } },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } },
      { 'id': 'land', 'type': 'fill', 'source': 'basemap', 'source-layer': 'earth', 'paint': { 'fill-color': `rgb(${landColour.join(',')})` } },
      { 'id': 'places', 'type': 'symbol', 'source': 'basemap', 'source-layer': 'places', 'layout': { 'text-field': ['get', 'name'], 'text-font': ['Test Sans Regular'] } },
    ],
  };

  beforeAll(() => {
    const tile = encodeVectorTile([
      { name: 'earth', features: [{ type: 'polygon', points: wholeTile() }] },
      // its name needs the font of the style: the request shows where the font is read from
      { name: 'places', features: [{ type: 'point', points: [[2048, 2048]], properties: { name: 'Kufstein' } }] },
    ]);
    archive = writeArchive(tilesCovering(bounds, 14, 15, tile), bounds, { tileType: 'mvt' }).bytes;

    style = document.createElement('style');
    style.textContent = 'sc-page-map ion-content, sc-page-map .map { display: block; width: 400px; height: 400px; }';
    document.head.appendChild(style);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /**
   * Serves the archive and, from the device (`device/…`), the style and its font;
   * nothing from the external urls, so a request there is an error.
   */
  const renderStyledMap = async ({ styleStatus = 200, withStyle = true } = {}) => {
    const n = ++maps;
    const archiveUrl = `assets/test-styled-map-${n}.pmtiles`;
    const files: string[] = [];
    const external: string[] = [];
    const passOn = globalThis.fetch.bind(globalThis);

    const serveFiles = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
      if (url.hostname === 'example.org') {
        external.push(decodeURIComponent(url.pathname));
        throw new TypeError('Failed to fetch');
      }
      if (url.pathname.startsWith(`/device/${n}/`)) {
        const file = decodeURIComponent(url.pathname.slice(`/device/${n}/`.length));
        files.push(file);
        if (file === 'style.json') {
          return styleStatus === 200 ? Response.json(styleOfData) : new Response('', { status: styleStatus });
        }
        // a glyph file without glyphs: the label is not drawn, but the font was read
        return new Response(new Uint8Array(), { status: 200 });
      }
      return passOn(input, init);
    };

    const server = serveArchive(archiveUrl, archive, 'ranges', serveFiles as typeof fetch);
    vi.stubGlobal('fetch', server.fetch);

    const base = `https://example.org/guide-${n}/assets/map`;
    const map: ResolvedGuideMap = {
      bounds,
      attribution: '&copy; OpenStreetMap',
      asset: { id: 'map', filename: 'map.pmtiles', externalUrl: `https://example.org/${archiveUrl}`, internalWebUrl: archiveUrl },
      ...(withStyle
        ? {
            style: { id: 'map-style', filename: 'style.json', externalUrl: `${base}/style.json`, internalWebUrl: `device/${n}/style.json` },
            styleFiles: [{ id: 'map-font', filename: 'font.pbf', externalUrl: `${base}/fonts/Test Sans Regular/0-255.pbf`, internalWebUrl: `device/${n}/font-regular-0-255.pbf` }],
          }
        : {}),
    };
    const facade: PageMapFacade = {
      ...createFacade([]),
      getStationService: () => ({ getStations: () => Promise.resolve(stations) }) as StationSource,
      getMapService: () => ({ getMap: () => Promise.resolve(map) }) as MapSource,
    };

    let root: HTMLElement;
    try {
      root = (await render(<sc-page-map facade={facade} />)).root;
    } catch {
      // render() takes an error logged while the page loads for an error of
      // the component's lifecycle; the page itself is rendered
      const pages = document.querySelectorAll('sc-page-map');
      root = pages[pages.length - 1] as HTMLElement;
    }
    return { root, server, files, external };
  };

  /** The colour of the screen in the middle of the map, as drawn */
  const colourInMap = async (root: HTMLElement) => {
    const rect = root.querySelector('.map')!.getBoundingClientRect();
    const base64 = await page.screenshot({ save: false });
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const scale = bitmap.width / window.innerWidth;
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixel = context.getImageData(Math.round((rect.left + rect.width / 2) * scale), Math.round((rect.top + rect.height / 2) * scale), 1, 1).data;
    return [pixel[0], pixel[1], pixel[2]];
  };

  const isLandColour = (colour: number[]) => colour.every((value, i) => Math.abs(value - landColour[i]) <= 8);

  it('draws the vector tiles with the style of the data, read from the device', async () => {
    const { root, server, files, external } = await renderStyledMap();

    await expect.poll(async () => isLandColour(await colourInMap(root))).toBe(true);
    expect(files).toContain('style.json');
    expect(server.requests.length).toBeGreaterThan(0);
    expect(external).toEqual([]);
    expect(root.querySelector('.maplibregl-ctrl-attrib')?.textContent).toContain('© OpenStreetMap');
  });

  it('reads the fonts of the style from the device, not from their external urls', async () => {
    const { files, external } = await renderStyledMap();

    await expect.poll(() => files).toContain('font-regular-0-255.pbf');
    expect(external).toEqual([]);
  });

  it('shows the stations on a blank map if the style cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { root } = await renderStyledMap({ styleStatus: 404 });

    await expect.poll(() => markers(root).length).toBe(2);
    expect(error).toHaveBeenCalledWith('could not read the map style', expect.stringMatching(/style\.json$/), expect.any(Error));
    expect(isLandColour(await colourInMap(root))).toBe(false);
  });

  it('shows the stations on a blank map if a vector map comes without a style', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { root } = await renderStyledMap({ withStyle: false });

    await expect.poll(() => markers(root).length).toBe(2);
    expect(error).toHaveBeenCalledWith('a vector map needs a style in the data', expect.stringMatching(/\.pmtiles$/));
  });
});
