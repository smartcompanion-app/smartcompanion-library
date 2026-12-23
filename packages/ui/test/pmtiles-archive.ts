import { zxyToTileId } from 'pmtiles';
import type { MapBounds } from '@smartcompanion/data';

/**
 * Writes small PMTiles v3 archives for tests: uncompressed, one root directory,
 * no leaf directories. See https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md
 */

export interface ArchiveTile {
  z: number;
  x: number;
  y: number;
  data: Uint8Array;
}

const HEADER_LENGTH = 127;
const TILE_TYPES = { mvt: 1, png: 2, jpeg: 3 };
const COMPRESSION_NONE = 1;

export const lonToTileX = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z);

export const latToTileY = (lat: number, z: number) => {
  const rad = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** z);
};

/**
 * One tile per position covering the bounds on every zoom level from minZoom
 * to maxZoom, each holding the same data.
 */
export function tilesCovering(bounds: MapBounds, minZoom: number, maxZoom: number, data: Uint8Array): ArchiveTile[] {
  const tiles: ArchiveTile[] = [];

  for (let z = minZoom; z <= maxZoom; z++) {
    for (let x = lonToTileX(bounds.west, z); x <= lonToTileX(bounds.east, z); x++) {
      for (let y = latToTileY(bounds.north, z); y <= latToTileY(bounds.south, z); y++) {
        tiles.push({ z, x, y, data });
      }
    }
  }

  return tiles;
}

function varints(values: number[]): number[] {
  const bytes: number[] = [];

  for (let value of values) {
    while (value >= 0x80) {
      bytes.push((value % 0x80) | 0x80);
      value = Math.floor(value / 0x80);
    }
    bytes.push(value);
  }

  return bytes;
}

export interface WrittenArchive {
  bytes: Uint8Array;
  /** Where each tile's data sits in the archive, by `z/x/y` */
  tileRanges: Map<string, { offset: number; length: number }>;
}

export interface ArchiveOptions {
  tileType?: keyof typeof TILE_TYPES;
  /**
   * Adds as many bytes to the metadata: pmtiles reads the first 16 KiB at once,
   * so only a larger archive tells a range response from the whole file.
   */
  padding?: number;
}

export function writeArchive(tiles: ArchiveTile[], bounds: MapBounds, { tileType = 'png', padding = 0 }: ArchiveOptions = {}): WrittenArchive {
  const entries = tiles.map(tile => ({ tile, tileId: zxyToTileId(tile.z, tile.x, tile.y) })).sort((a, b) => a.tileId - b.tileId);

  let dataLength = 0;
  const offsets = entries.map(({ tile }) => {
    const offset = dataLength;
    dataLength += tile.data.length;
    return offset;
  });

  // columns: tile id deltas, run lengths, lengths, offsets (written as offset + 1)
  const directory = new Uint8Array([
    ...varints([entries.length]),
    ...varints(entries.map(({ tileId }, i) => tileId - (i === 0 ? 0 : entries[i - 1].tileId))),
    ...varints(entries.map(() => 1)),
    ...varints(entries.map(({ tile }) => tile.data.length)),
    ...varints(offsets.map(offset => offset + 1)),
  ]);
  const metadata = new TextEncoder().encode(JSON.stringify({ padding: ' '.repeat(padding) }));

  const directoryOffset = HEADER_LENGTH;
  const metadataOffset = directoryOffset + directory.length;
  const dataOffset = metadataOffset + metadata.length;

  if (metadataOffset > 16384) {
    throw new Error('the root directory has to fit into the first 16 KiB');
  }

  const bytes = new Uint8Array(dataOffset + dataLength);
  const view = new DataView(bytes.buffer);
  const uint64 = (at: number, value: number) => view.setBigUint64(at, BigInt(value), true);
  const e7 = (at: number, value: number) => view.setInt32(at, Math.round(value * 1e7), true);
  const zooms = entries.map(({ tile }) => tile.z);

  bytes.set(new TextEncoder().encode('PMTiles'), 0);
  bytes[7] = 3;
  uint64(8, directoryOffset);
  uint64(16, directory.length);
  uint64(24, metadataOffset);
  uint64(32, metadata.length);
  uint64(40, dataOffset); // no leaf directories
  uint64(48, 0);
  uint64(56, dataOffset);
  uint64(64, dataLength);
  uint64(72, entries.length);
  uint64(80, entries.length);
  uint64(88, entries.length);
  bytes[96] = 1; // clustered
  bytes[97] = COMPRESSION_NONE; // directories and metadata
  bytes[98] = COMPRESSION_NONE; // tiles
  bytes[99] = TILE_TYPES[tileType];
  bytes[100] = Math.min(...zooms);
  bytes[101] = Math.max(...zooms);
  e7(102, bounds.west);
  e7(106, bounds.south);
  e7(110, bounds.east);
  e7(114, bounds.north);
  bytes[118] = Math.min(...zooms);
  e7(119, (bounds.west + bounds.east) / 2);
  e7(123, (bounds.south + bounds.north) / 2);

  bytes.set(directory, directoryOffset);
  bytes.set(metadata, metadataOffset);

  const tileRanges = new Map<string, { offset: number; length: number }>();
  entries.forEach(({ tile }, i) => {
    bytes.set(tile.data, dataOffset + offsets[i]);
    tileRanges.set(`${tile.z}/${tile.x}/${tile.y}`, { offset: dataOffset + offsets[i], length: tile.data.length });
  });

  return { bytes, tileRanges };
}

export type ServerMode = 'ranges' | 'whole-file' | 'offline';

export interface ArchiveServer {
  fetch: typeof fetch;
  /** Can be changed between requests, e.g. to go offline */
  mode: ServerMode;
  /** The requests for the archive, with their Range header if any */
  requests: Array<{ range: string | null }>;
}

/**
 * A fetch serving the archive at one URL, and passing any other URL on:
 * - `ranges`: answers range requests with the range, as a web server does
 * - `whole-file`: answers every request with the whole file, as a service worker
 *   without a range plugin, or a file server without range support, does
 * - `offline`: fails every request, as fetch does without a network and cache
 */
export function serveArchive(url: string, bytes: Uint8Array, mode: ServerMode, passOn: typeof fetch = fetch): ArchiveServer {
  const requests: Array<{ range: string | null }> = [];
  const server: ArchiveServer = { fetch: undefined as unknown as typeof fetch, mode, requests };

  const serve = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const requestUrl = input instanceof Request ? input.url : String(input);

    if (requestUrl !== url) {
      return passOn(input, init);
    }

    const range = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)).get('range');
    requests.push({ range });

    if (server.mode === 'offline') {
      throw new TypeError('Failed to fetch');
    }

    const match = range?.match(/^bytes=(\d+)-(\d+)$/);

    if (server.mode === 'ranges' && match) {
      const start = Number(match[1]);
      const end = Math.min(Number(match[2]), bytes.length - 1);
      const part = bytes.slice(start, end + 1);
      return new Response(part, {
        status: 206,
        headers: { 'Content-Length': String(part.length), 'Content-Range': `bytes ${start}-${end}/${bytes.length}` },
      });
    }

    return new Response(bytes.slice(), { status: 200, headers: { 'Content-Length': String(bytes.length) } });
  };

  server.fetch = serve as typeof fetch;
  return server;
}
