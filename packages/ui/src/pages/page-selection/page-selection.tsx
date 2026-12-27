import { Component, State, Prop, Host, h } from '@stencil/core';
import { StationListFacade } from '../../contracts';
import { Station } from '@smartcompanion/data';
import { openStation, getStations, label } from '../../utils';

@Component({
  tag: 'sc-page-selection',
  styleUrl: 'page-selection.scss',
})
export class PageSelection {
  @State() input: string = '';

  @State() stations: Station[] = [];

  /**
   * Background color of the header toolbar, either 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() headerBackgroundColor: 'primary' | 'secondary' = 'primary';
  /**
   * If tour id is given, stations only for the tour are queried.
   * Tour id 'default' is a placeholder for the default tour id.
   */
  @Prop() tourId: string | null = null;

  /**
   * Maximum length of the input field, default to 2
   */
  @Prop() maxLength = 2;

  /** The service facade instance */
  @Prop() facade: StationListFacade;

  async componentWillLoad() {
    await this.facade.getMenuService().enable();
    this.stations = await getStations(this.facade, this.tourId);
  }

  private addToInput(input: string) {
    if (this.input.length >= this.maxLength) {
      this.input = this.input.slice(0, -1) + input;
    } else {
      this.input += input;
    }
  }

  private clearLastInput = () => {
    if (this.input.length > 0) {
      this.input = this.input.slice(0, -1);
    }
  };

  private handleNumber = (e: CustomEvent<number>) => {
    this.addToInput(`${e.detail}`);
  };

  private checkStation = async () => {
    const station = this.stations.find(station => station.number == this.input);
    this.input = '';

    if (station !== undefined) {
      this.openStation(station.id);
    }
  };

  private openStation(stationId: string) {
    openStation(this.facade, stationId, this.tourId);
  }

  render() {
    return (
      <Host>
        <ion-header>
          <ion-toolbar color={this.headerBackgroundColor}>
            <ion-buttons slot="start">
              <ion-menu-button />
            </ion-buttons>
            <ion-title>{this.facade.__('menu-selection')}</ion-title>
          </ion-toolbar>
        </ion-header>
        <ion-content fullscreen={true}>
          <div slot="fixed" class="station-selection-content">
            <div data-testid="numpad-input" class="numpad-input" aria-live="polite">
              {this.input}
            </div>
            <sc-numpad
              full
              deleteLabel={label(this.facade, 'label-delete')}
              confirmLabel={label(this.facade, 'label-confirm')}
              onConfirm={this.checkStation}
              onDelete={this.clearLastInput}
              onNumber={this.handleNumber}
            />
          </div>
        </ion-content>
      </Host>
    );
  }
}
