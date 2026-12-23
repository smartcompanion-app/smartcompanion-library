import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PMTiles, Protocol } from 'pmtiles';
import { RangeOrWholeFileSource, getMapArchiveProtocol, openMapArchive } from './map-archive.js';
import { ArchiveServer, ServerMode, serveArchive, tilesCovering, writeArchive } from '../../../test/pmtiles-archive';

const url = 'https://example.org/assets/map-1.pmtiles';
const bounds = { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 };

// one distinct tile per position, so that a wrong offset reads the wrong tile
const tiles = tilesCovering(bounds, 17, 18, new Uint8Array()).map((tile, i) => ({ ...tile, data: new TextEncoder().encode(`tile ${i} ${tile.z}/${tile.x}/${tile.y}`) }));
const { bytes } = writeArchive(tiles, bounds, { padding: 20000 });
const [firstTile, lastTile] = [tiles[0], tiles[tiles.length - 1]];

const text = (data: ArrayBuffer | Uint8Array | undefined) => new TextDecoder().decode(data);

describe('RangeOrWholeFileSource', () => {
  let server: ArchiveServer;

  const open = (mode: ServerMode) => {
    server = serveArchive(url, bytes, mode);
    vi.stubGlobal('fetch', server.fetch);
    return new PMTiles(new RangeOrWholeFileSource(url));
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('the archive is larger than the first read, so a whole file response cannot pass for it', () => {
    expect(bytes.length).toBeGreaterThan(16384);
  });

  test('reads header and tiles with range requests from a server serving ranges', async () => {
    const archive = open('ranges');

    expect(await archive.getHeader()).toMatchObject({ minZoom: 17, maxZoom: 18, tileType: 2 });
    expect(text((await archive.getZxy(firstTile.z, firstTile.x, firstTile.y))?.data)).toBe(text(firstTile.data));
    expect(text((await archive.getZxy(lastTile.z, lastTile.x, lastTile.y))?.data)).toBe(text(lastTile.data));

    expect(server.requests.length).toBeGreaterThan(1);
    expect(server.requests.every(request => request.range !== null)).toBe(true);
  });

  test('a tile outside the archive is not found', async () => {
    const archive = open('ranges');
    expect(await archive.getZxy(17, 0, 0)).toBeUndefined();
  });

  test('reads the whole file once from a server that ignores ranges', async () => {
    const archive = open('whole-file');

    expect(await archive.getHeader()).toMatchObject({ minZoom: 17, maxZoom: 18 });
    for (const tile of tiles) {
      expect(text((await archive.getZxy(tile.z, tile.x, tile.y))?.data)).toBe(text(tile.data));
    }

    // the first range request, answered with the whole file, then the file once
    expect(server.requests).toEqual([{ range: 'bytes=0-16383' }, { range: null }]);
  });

  test('reads the whole file once when several reads find out at the same time', async () => {
    open('whole-file');
    const source = new RangeOrWholeFileSource(url);

    const reads = await Promise.all([source.getBytes(0, 20000), source.getBytes(100, 20000), source.getBytes(200, 20000)]);

    expect(reads.map(read => read.data.byteLength)).toEqual([20000, 20000, 20000]);
    expect(server.requests.filter(request => request.range === null)).toHaveLength(1);
  });

  test('offline without a cache, reading fails and is tried again once online', async () => {
    open('offline');
    const source = new RangeOrWholeFileSource(url);

    await expect(source.getBytes(0, 100)).rejects.toThrow('Failed to fetch');

    server.mode = 'ranges';
    expect((await source.getBytes(0, 100)).data.byteLength).toBe(100);
  });

  test('a failed whole file download is tried again', async () => {
    open('whole-file');
    const source = new RangeOrWholeFileSource(url);
    const passOn = server.fetch;

    // the range request gets the whole file, the download that follows fails
    let calls = 0;
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => (++calls === 2 ? Promise.reject(new TypeError('Failed to fetch')) : passOn(input, init)));

    await expect(source.getBytes(0, 100)).rejects.toThrow('Failed to fetch');
    expect((await source.getBytes(0, 100)).data.byteLength).toBe(100);
  });

  test('an error response for the whole file is not read as the archive', async () => {
    const source = new RangeOrWholeFileSource(url);
    let calls = 0;
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        ++calls === 1 ? new Response(bytes.slice(), { status: 200, headers: { 'Content-Length': String(bytes.length) } }) : new Response('not found', { status: 404 }),
      ),
    );

    await expect(source.getBytes(0, 100)).rejects.toThrow('Bad response code: 404');
  });
});

describe('the pmtiles protocol', () => {
  let register: ReturnType<typeof vi.fn<(name: string, protocol: Protocol) => void>>;

  beforeEach(() => {
    register = vi.fn<(name: string, protocol: Protocol) => void>();
  });

  test('is created and registered once', () => {
    const protocol = getMapArchiveProtocol(register);

    expect(getMapArchiveProtocol(register)).toBe(protocol);
    // a module before this test may have registered it already
    expect(register.mock.calls.length).toBeLessThanOrEqual(1);
  });

  test('opens an archive once per url', async () => {
    vi.stubGlobal('fetch', serveArchive(url, bytes, 'ranges').fetch);
    const protocol = getMapArchiveProtocol(register);
    const archive = await openMapArchive(protocol, url);

    expect(await openMapArchive(protocol, url)).toBe(archive);
    expect(protocol.get(url)).toBe(archive);
    vi.unstubAllGlobals();
  });

  test('replaces an archive whose header could not be read, so a map opened offline works once online', async () => {
    const server = serveArchive(url.replace('map-1', 'map-2'), bytes, 'offline');
    vi.stubGlobal('fetch', server.fetch);
    const protocol = getMapArchiveProtocol(register);

    const offline = await openMapArchive(protocol, url.replace('map-1', 'map-2'));
    await expect(offline.getHeader()).rejects.toThrow('Failed to fetch');
    // pmtiles keeps the failed read: the same archive fails again online
    server.mode = 'ranges';
    await expect(offline.getHeader()).rejects.toThrow('Failed to fetch');

    const online = await openMapArchive(protocol, url.replace('map-1', 'map-2'));
    expect(online).not.toBe(offline);
    expect(await online.getHeader()).toMatchObject({ minZoom: 17, maxZoom: 18 });
    vi.unstubAllGlobals();
  });
});
