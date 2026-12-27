import { Component, Prop, State, Host, h } from '@stencil/core';
import { StationListFacade } from '../../contracts';
import { Station } from '@smartcompanion/data';
import { getImageUrl, getMenuButton, getSortedStations, openStation } from '../../utils';

@Component({
  tag: 'sc-page-station-image-list',
  styleUrl: 'page-station-image-list.scss',
})
export class PageStationImageList {
  @State() stations: Station[] = [];

  /**
   * Background color of the header toolbar, either 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() headerBackgroundColor: 'primary' | 'secondary' = 'primary';

  /**
   * The ID of the tour to display stations for, or null if all stations should be displayed
   */
  @Prop() tourId: string | null = null;

  /** The service facade instance */
  @Prop() facade: StationListFacade;

  async componentWillLoad() {
    this.stations = await getSortedStations(this.facade, this.tourId);
    await this.facade.getMenuService().enable();
  }

  private openStation(stationId: string) {
    openStation(this.facade, stationId, this.tourId);
  }

  private handleOpenStation = (e: Event) => {
    const stationId = (e.currentTarget as HTMLElement).dataset.stationId;
    if (stationId !== undefined) {
      this.openStation(stationId);
    }
  };

  private handleBack = () => {
    this.facade.getRoutingService().back('/tours');
  };

  render() {
    return (
      <Host>
        <ion-header>
          <ion-toolbar color={this.headerBackgroundColor}>
            <ion-buttons slot="start">{getMenuButton(this.tourId !== null, this.handleBack)}</ion-buttons>
            <ion-title>{this.facade.__('station-list')}</ion-title>
          </ion-toolbar>
        </ion-header>
        <ion-content class="station-image-list">
          {/* A list of cards, not an ion-list: inside one, Ionic makes each card's ion-item a list item of its own, nested in the card's. */}
          <div class="station-image-list-cards" role="list">
            {this.stations.map(station => (
              <ion-card role="listitem">
                <ion-item lines="none">
                  <ion-avatar slot="start">
                    <sc-station-icon size="large">{station.number}</sc-station-icon>
                  </ion-avatar>
                  <ion-label>
                    <h2>{station.title}</h2>
                    <p>{station.subtitle}</p>
                  </ion-label>
                </ion-item>
                <img class="station-image-list-image" src={getImageUrl(station)} />
                <ion-card-content>
                  <p class="station-image-list-description">{station.description}</p>
                  <ion-button data-station-id={station.id} onClick={this.handleOpenStation}>
                    {this.facade.__('view')}
                  </ion-button>
                </ion-card-content>
              </ion-card>
            ))}
          </div>
        </ion-content>
      </Host>
    );
  }
}
