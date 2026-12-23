import { Component, Prop, Host, getAssetPath, h } from '@stencil/core';
// maplibre-gl 6 dropped its default export, so the classes are named imports.
// They double as the types, which is why there is no separate `import type`.
import { AttributionControl, Map as MapLibreMap, MapOptions, Marker as MapLibreMarker, StyleSpecification, addProtocol, getWorkerUrl, setWorkerUrl } from 'maplibre-gl';
import { PageMapFacade } from '../../contracts';
import { Asset, Station } from '@smartcompanion/data';
import { getMenuButton, getStations, openStation } from '../../utils';
import {
  EMPTY_STYLE,
  createStationMarkerElement,
  getMapArchiveStyle,
  getMapBounds,
  getMapCenter,
  getMapStyle,
  getStyleFileRequest,
  prepareMapStyle,
  toMapBoundsArray,
} from './page-map-utils.js';
import { getMapArchiveProtocol, openMapArchive } from './map-archive.js';
import { Header, TileType } from 'pmtiles';

/**
 * Points maplibre at the worker shipped with this component.
 *
 * maplibre looks for its worker next to its own module, which bundling into a
 * Stencil chunk leaves without it, so every map logged "Worker failed to load".
 * An app that serves the worker itself and set the URL keeps its own.
 */
function useBundledWorker() {
  if (getWorkerUrl() !== '') {
    return;
  }
  try {
    setWorkerUrl(getAssetPath('./assets/maplibre-gl-worker.mjs'));
  } catch {
    // The custom-elements build has no asset path until the app calls
    // setAssetPath(); maplibre then falls back to its own lookup.
  }
}

@Component({
  styleUrl: 'page-map.scss',
  tag: 'sc-page-map',
  // Only in the build output: stencil.config.ts copies maplibre-gl's worker
  // in. Declared so that an app's build copies the folder from the collection.
  assetsDirs: ['assets'],
})
export class PageMap {
  protected map!: MapLibreMap;
  private markers: MapLibreMarker[] = [];
  private mapContainer!: HTMLDivElement;
  private disconnected = false;

  /**
   * Background color of the header toolbar, either 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() headerBackgroundColor: 'primary' | 'secondary' = 'primary';

  /**
   * Enable Back Button instead of Menu Button
   */
  @Prop() enableBackButton: boolean = false;

  /**
   * Where the back button goes when there is no previous page to return to,
   * e.g. after opening a deep link. Defaults to `/`. Only used if
   * enableBackButton is true
   */
  @Prop() defaultBackButtonHref: string | null = null;

  /**
   * If tour id is given, stations only for the tour are shown.
   * Tour id 'default' is a placeholder for the default tour id.
   */
  @Prop() tourId: string | null = null;

  /**
   * Map bounds for the map in top left Lat/Lng, bottom right Lat/Lng.
   * Required with mapStyleUrl or tileUrlTemplate; the map of the data has its own.
   */
  @Prop() mapBounds?: Array<number>;

  /**
   * Map style URL for vector maps, e.g., 'https://demotiles.maplibre.org/style.json'.
   * Takes precedence over the map of the data. Without this, tileUrlTemplate or
   * a map in the data, the page has nothing to show.
   */
  @Prop() mapStyleUrl: string | null = null;

  /**
   * Raster map tiles URL, e.g., 'assets/map/{z}/{y}/{x}.jpeg'.
   * Takes precedence over the map of the data.
   */
  @Prop() tileUrlTemplate: string | null = null;

  /**
   * Map attribution for the map; the map of the data brings its own
   */
  @Prop() mapAttribution: string = '';

  /** The service facade instance */
  @Prop() facade!: PageMapFacade;

  async componentWillLoad() {
    await this.facade.getMenuService().enable();
  }

  async componentDidLoad() {
    useBundledWorker();

    const { attribution, ...options } = await this.getMapOptions();

    // the page may have been left while the map of the data was read
    if (this.disconnected) {
      return;
    }

    this.map = new MapLibreMap({
      ...options,
      attributionControl: false,
      container: this.mapContainer,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });

    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new AttributionControl({ customAttribution: attribution, compact: false }));

    await this.stationMarkers();
  }

  /**
   * The map given by the props, or else the map of the data: a PMTiles archive,
   * read from the device if it was downloaded for offline use.
   */
  private async getMapOptions(): Promise<
    Pick<MapOptions, 'bounds' | 'center' | 'maxBounds' | 'maxZoom' | 'minZoom' | 'style' | 'transformRequest' | 'zoom'> & { attribution: string }
  > {
    if (this.mapStyleUrl !== null || this.tileUrlTemplate !== null) {
      if (this.mapBounds === undefined) {
        throw new Error('PageMap requires mapBounds with mapStyleUrl or tileUrlTemplate');
      }

      return {
        attribution: this.mapAttribution,
        center: getMapCenter(this.mapBounds),
        maxBounds: getMapBounds(this.mapBounds),
        maxZoom: 18,
        minZoom: 17,
        style: getMapStyle(this.mapStyleUrl, this.tileUrlTemplate, this.mapAttribution),
        zoom: 17,
      };
    }

    const map = await this.facade.getMapService?.().getMap();

    if (!map) {
      throw new Error('PageMap requires mapStyleUrl, tileUrlTemplate or a map in the data');
    }

    const url = map.asset.internalWebUrl || map.asset.externalUrl;
    const archive = await openMapArchive(
      getMapArchiveProtocol((name, protocol) => addProtocol(name, protocol.tile)),
      url,
    );
    const mapBounds = toMapBoundsArray(map.bounds);
    const attribution = map.attribution ?? this.mapAttribution;
    let header: Header | undefined;

    try {
      header = await archive.getHeader();
    } catch (error) {
      // without its header the archive cannot be read: the map shows the stations on a blank background
      console.error('could not read the map', url, error);
    }

    const minZoom = map.minZoom ?? header?.minZoom;
    const maxZoom = map.maxZoom ?? header?.maxZoom;
    let style: StyleSpecification = getMapArchiveStyle(url, attribution);

    if (map.style) {
      style = await this.getStyleOfData(map.style, url);
    } else if (header?.tileType === TileType.Mvt) {
      console.error('a vector map needs a style in the data', url);
      style = EMPTY_STYLE;
    }

    return {
      attribution,
      // with no zoom levels known, the view fits the bounds
      ...(minZoom === undefined ? { bounds: getMapBounds(mapBounds) } : { center: getMapCenter(mapBounds), zoom: minZoom }),
      maxBounds: getMapBounds(mapBounds),
      maxZoom,
      minZoom,
      style,
      transformRequest: getStyleFileRequest(map.styleFiles ?? [], window.location.href),
    };
  }

  /**
   * The style of the data, read from the device once downloaded; a style that
   * cannot be read leaves the map blank, with the stations on it.
   */
  private async getStyleOfData(styleAsset: Asset, archiveUrl: string): Promise<StyleSpecification> {
    const styleUrl = styleAsset.internalWebUrl || styleAsset.externalUrl;

    try {
      const response = await fetch(styleUrl);
      if (!response.ok) {
        throw new Error(`Bad response code: ${response.status}`);
      }
      return prepareMapStyle((await response.json()) as StyleSpecification, archiveUrl, new URL(styleAsset.externalUrl, window.location.href).href);
    } catch (error) {
      console.error('could not read the map style', styleUrl, error);
      return EMPTY_STYLE;
    }
  }

  disconnectedCallback() {
    this.disconnected = true;
    for (const marker of this.markers) {
      marker.remove();
    }

    this.markers = [];
    this.map?.remove();
  }

  private async stationMarkers() {
    const stations: Station[] = await getStations(this.facade, this.tourId);

    for (const station of stations) {
      if (station.latitude !== undefined && station.longitude !== undefined) {
        const markerElement = createStationMarkerElement(station.number ?? '');

        const marker = new MapLibreMarker({ anchor: 'bottom', element: markerElement });

        marker.setLngLat([station.longitude, station.latitude]);
        marker.on('click', () => {
          openStation(this.facade, station.id, this.tourId);
        });
        marker.addTo(this.map);

        this.markers.push(marker);
      }
    }
  }

  private handleBack = () => {
    this.facade.getRoutingService().back(this.defaultBackButtonHref || undefined);
  };

  render() {
    return (
      <Host>
        <ion-header>
          <ion-toolbar color={this.headerBackgroundColor}>
            <ion-buttons slot="start">{getMenuButton(this.enableBackButton, this.handleBack)}</ion-buttons>
            <ion-title>{this.facade.__('menu-map')}</ion-title>
          </ion-toolbar>
        </ion-header>
        <ion-content>
          <div class="map" slot="fixed" ref={el => (this.mapContainer = el!)}></div>
        </ion-content>
      </Host>
    );
  }
}
