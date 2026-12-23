/**
 * Packs the raster tiles Storybook serves under map-assets/ into a PMTiles
 * archive, for the page-map story that reads the map of the data:
 *
 *   node test/write-storybook-map.ts
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type ArchiveTile, writeArchive } from './pmtiles-archive.ts';

const tilesDir = join(import.meta.dirname, '../.storybook/public/map-assets');
const bounds = { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 };
const tiles: ArchiveTile[] = [];

// laid out as {z}/{y}/{x}.jpeg, as the tileUrlTemplate of the story reads them
for (const z of readdirSync(tilesDir).filter(name => /^\d+$/.test(name))) {
  for (const y of readdirSync(join(tilesDir, z)).filter(name => /^\d+$/.test(name))) {
    for (const file of readdirSync(join(tilesDir, z, y)).filter(name => name.endsWith('.jpeg'))) {
      tiles.push({ z: Number(z), x: Number(file.replace('.jpeg', '')), y: Number(y), data: readFileSync(join(tilesDir, z, y, file)) });
    }
  }
}

const target = join(tilesDir, 'map.pmtiles');
writeFileSync(target, writeArchive(tiles, bounds, { tileType: 'jpeg' }).bytes);
console.log(`${tiles.length} tiles written to ${target}`);
