import { describe, expect, it } from 'vitest';
import type { StyleSpecification } from 'maplibre-gl';
import type { Asset } from '@smartcompanion/data';
import { getStyleFileRequest, prepareMapStyle } from './page-map-utils';

const styleUrl = 'https://example.org/leon/assets/map/style.json';

const style = (overrides: Partial<StyleSpecification> = {}): StyleSpecification => ({
  version: 8,
  sources: {
    basemap: { type: 'vector', url: 'pmtiles://map.pmtiles', attribution: '© OpenStreetMap' },
    hillshade: { type: 'raster-dem', url: 'https://tiles.example.com/dem.json' },
  },
  layers: [{ 'id': 'earth', 'type': 'fill', 'source': 'basemap', 'source-layer': 'earth' }],
  ...overrides,
});

describe('prepareMapStyle', () => {
  it('reads every pmtiles source from the archive of the data', () => {
    const prepared = prepareMapStyle(style(), 'local://map-1.pmtiles', styleUrl);

    expect(prepared.sources.basemap).toEqual({ type: 'vector', url: 'pmtiles://local://map-1.pmtiles', attribution: '© OpenStreetMap' });
  });

  it('leaves other sources as they are', () => {
    expect(prepareMapStyle(style(), 'local://map-1.pmtiles', styleUrl).sources.hillshade).toEqual(style().sources.hillshade);
  });

  it('resolves glyphs and sprite relative to the style, keeping the placeholders', () => {
    const prepared = prepareMapStyle(style({ glyphs: 'fonts/{fontstack}/{range}.pbf', sprite: 'sprites/light' }), 'map.pmtiles', styleUrl);

    expect(prepared.glyphs).toBe('https://example.org/leon/assets/map/fonts/{fontstack}/{range}.pbf');
    expect(prepared.sprite).toBe('https://example.org/leon/assets/map/sprites/light');
  });

  it('resolves every sprite of a list', () => {
    const prepared = prepareMapStyle(
      style({
        sprite: [
          { id: 'default', url: 'sprites/light' },
          { id: 'extra', url: 'https://cdn.example.com/extra' },
        ],
      }),
      'map.pmtiles',
      styleUrl,
    );

    expect(prepared.sprite).toEqual([
      { id: 'default', url: 'https://example.org/leon/assets/map/sprites/light' },
      { id: 'extra', url: 'https://cdn.example.com/extra' },
    ]);
  });

  it('keeps absolute glyphs and leaves out what the style does not have', () => {
    const prepared = prepareMapStyle(style({ glyphs: 'https://fonts.example.com/{fontstack}/{range}.pbf' }), 'map.pmtiles', styleUrl);

    expect(prepared.glyphs).toBe('https://fonts.example.com/{fontstack}/{range}.pbf');
    expect(prepared).not.toHaveProperty('sprite');
  });

  it('leaves the style it was given unchanged', () => {
    const given = style({ glyphs: 'fonts/{fontstack}/{range}.pbf' });
    prepareMapStyle(given, 'local://map-1.pmtiles', styleUrl);

    expect(given).toEqual(style({ glyphs: 'fonts/{fontstack}/{range}.pbf' }));
  });
});

describe('getStyleFileRequest', () => {
  const font: Asset = {
    id: 'font',
    filename: 'map-font-regular-0-255.pbf',
    externalUrl: 'https://example.org/leon/assets/map/fonts/Noto Sans Regular/0-255.pbf',
    internalWebUrl: 'local://map-font-regular-0-255.pbf',
  };
  const sprite: Asset = {
    id: 'sprite',
    filename: 'map-sprite.json',
    externalUrl: 'https://example.org/leon/assets/map/sprites/light.json',
    internalWebUrl: 'local://map-sprite.json',
  };
  const notDownloaded: Asset = { id: 'png', filename: 'map-sprite.png', externalUrl: 'https://example.org/leon/assets/map/sprites/light.png' };

  const request = getStyleFileRequest([font, sprite, notDownloaded], 'https://app.example.com/index.html');

  it('sends a request for a style file to the file on the device, however its url is encoded', () => {
    expect(request('https://example.org/leon/assets/map/fonts/Noto%20Sans%20Regular/0-255.pbf')).toEqual({ url: 'local://map-font-regular-0-255.pbf' });
    expect(request('https://example.org/leon/assets/map/sprites/light.json')).toEqual({ url: 'local://map-sprite.json' });
  });

  it('leaves a style file that was not downloaded to the network', () => {
    expect(request('https://example.org/leon/assets/map/sprites/light.png')).toBeUndefined();
  });

  it('takes relative external urls relative to the page', () => {
    const relative: Asset = { id: 'font', filename: 'font.pbf', externalUrl: 'data/assets/map/fonts/Noto Sans Regular/0-255.pbf', internalWebUrl: 'local://font.pbf' };

    expect(getStyleFileRequest([relative], 'https://app.example.com/index.html')('https://app.example.com/data/assets/map/fonts/Noto%20Sans%20Regular/0-255.pbf')).toEqual({
      url: 'local://font.pbf',
    });
  });

  it('leaves any other request as it is', () => {
    expect(request('https://example.org/leon/assets/map/fonts/Noto%20Sans%20Regular/256-511.pbf')).toBeUndefined();
    expect(request('pmtiles://local://map-1.pmtiles/14/8775/5743')).toBeUndefined();
  });
});
