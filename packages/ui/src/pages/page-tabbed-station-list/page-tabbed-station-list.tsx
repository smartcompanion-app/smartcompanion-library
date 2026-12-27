import { Component, Host, Element, h, Prop } from '@stencil/core';
import { StationListFacade } from '../../contracts';
import { label } from '../../utils';

@Component({
  tag: 'sc-page-tabbed-station-list',
  styleUrl: 'page-tabbed-station-list.scss',
})
export class PageTabbedStationList {
  @Element() element: HTMLScPageTabbedStationListElement;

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
    await this.facade.getMenuService().enable();
  }

  async componentDidLoad() {
    const tabButton = this.element.querySelector('#tab-button-tab-images') as HTMLElement | null;
    if (tabButton !== null) {
      await tabButton.click();
    }
  }

  render() {
    return (
      <Host>
        <ion-tabs>
          <ion-tab tab="tab-images">
            <sc-page-station-image-list class="ion-page" facade={this.facade} tourId={this.tourId} headerBackgroundColor={this.headerBackgroundColor} />
          </ion-tab>
          <ion-tab tab="tab-list">
            <sc-page-station-list class="ion-page" facade={this.facade} tourId={this.tourId} headerBackgroundColor={this.headerBackgroundColor} />
          </ion-tab>
          <ion-tab-bar slot="bottom">
            <ion-tab-button selected tab="tab-images" aria-label={label(this.facade, 'label-images')}>
              <ion-icon name="images" aria-hidden="true"></ion-icon>
            </ion-tab-button>
            <ion-tab-button tab="tab-list" aria-label={label(this.facade, 'label-list')}>
              <ion-icon name="list" aria-hidden="true"></ion-icon>
            </ion-tab-button>
          </ion-tab-bar>
        </ion-tabs>
      </Host>
    );
  }
}
