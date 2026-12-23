import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { MapSource, Menu, PageMapFacade, StationListFacade, StationSource, TranslationKey } from '../../contracts';
import { h } from '@stencil/core';
import { PageMap } from './page-map';
import { Station } from '@smartcompanion/data';

const meta = {
  title: 'Pages/Page Map',
  tags: ['autodocs'],
  component: PageMap,
  render: args => (
    <div style={{ width: '100vw', height: '100vh' }}>
      <sc-page-map {...args} />
    </div>
  ),
} satisfies Meta<PageMap>;

export default meta;

type Story = StoryObj<PageMap>;

export const Example: Story = {
  args: {
    mapBounds: [47.58308, 12.166456, 47.578141, 12.171476],
    tileUrlTemplate: 'map-assets/{z}/{y}/{x}.jpeg',
    mapAttribution: '&copy; basemap.at',

    facade: {
      getStationService: () =>
        ({
          getStations: () =>
            Promise.resolve([{ id: '1', number: '1', latitude: 47.58, longitude: 12.168 } as Station, { id: '2', number: '2', latitude: 47.579, longitude: 12.169 } as Station]),
        }) as StationSource,
      getMenuService: () =>
        ({
          enable: () => {
            console.log('Menu enabled');
            return Promise.resolve();
          },
        }) as Menu,
      __: (key: TranslationKey) => {
        switch (key) {
          case 'menu-map':
            return 'Map';
          default:
            return key;
        }
      },
    } as StationListFacade,
  },
};

/**
 * The map of the data: the same tiles, packed into a PMTiles archive that the
 * data lists as an asset (written by test/write-storybook-map.ts). Read with
 * range requests, so only the tiles shown are loaded.
 */
export const FromTheData: Story = {
  args: {
    facade: {
      ...(Example.args!.facade as StationListFacade),
      getMapService: () =>
        ({
          getMap: () =>
            Promise.resolve({
              asset: { id: 'map', filename: 'map.pmtiles', externalUrl: 'map-assets/map.pmtiles', internalWebUrl: 'map-assets/map.pmtiles' },
              bounds: { north: 47.58308, south: 47.578141, east: 12.171476, west: 12.166456 },
              attribution: '&copy; basemap.at',
            }),
        }) as MapSource,
    } as PageMapFacade,
  },
};

const leonStations = [
  { id: 's1', number: '1', latitude: 47.285164, longitude: 12.828902 },
  { id: 's2', number: '2', latitude: 47.284611, longitude: 12.828399 },
  { id: 's3', number: '3', latitude: 47.286279, longitude: 12.824767 },
  { id: 's4', number: '4', latitude: 47.286388, longitude: 12.823829 },
  { id: 's5', number: '5', latitude: 47.287663, longitude: 12.824471 },
  { id: 's6', number: '6', latitude: 47.288505, longitude: 12.814623 },
  { id: 's7', number: '7', latitude: 47.286181, longitude: 12.809477 },
  { id: 's8', number: '8', latitude: 47.283671, longitude: 12.816775 },
  { id: 's9', number: '9', latitude: 47.277166, longitude: 12.85123 },
  { id: 's10', number: '10', latitude: 47.286553, longitude: 12.82438 },
] as Station[];

const vectorFile = (id: string, path: string) => ({ id, filename: path.replace(/\//g, '-'), externalUrl: `map-vector/${path}` });

/**
 * A vector map of the data, from the Leon example of the data format: an
 * OpenStreetMap extract by Protomaps, drawn with the style the data lists,
 * whose fonts and icons are assets of the data too. Nothing of the style
 * ships with the library.
 */
export const VectorFromTheData: Story = {
  args: {
    facade: {
      ...(Example.args!.facade as StationListFacade),
      getStationService: () => ({ getStations: () => Promise.resolve(leonStations) }) as StationSource,
      getMapService: () =>
        ({
          getMap: () =>
            Promise.resolve({
              asset: vectorFile('map', 'map.pmtiles'),
              bounds: { north: 47.291, south: 47.2745, east: 12.855, west: 12.806 },
              minZoom: 13,
              maxZoom: 19,
              attribution: '<a href="https://github.com/protomaps/basemaps">Protomaps</a> &copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
              style: vectorFile('map-style', 'style.json'),
              styleFiles: [
                ...['Regular', 'Medium', 'Italic'].map(font => vectorFile(`map-font-${font}`, `fonts/Noto Sans ${font}/0-255.pbf`)),
                ...['light.json', 'light.png', 'light@2x.json', 'light@2x.png'].map(file => vectorFile(`map-sprite-${file}`, `sprites/${file}`)),
              ],
            }),
        }) as MapSource,
    } as PageMapFacade,
  },
};
