import { Component, Prop, State, h } from '@stencil/core';
import { PageLoadingFacade } from '../../contracts';

@Component({
  tag: 'sc-page-loading',
  styleUrl: 'page-loading.scss',
})
export class PageLoading {
  @State() progress: number = 1;

  /**
   * Loading Spinner Color 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() spinnerColor: 'primary' | 'secondary' = 'primary';

  /**
   * Loading Progress Bar Color 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() progressBarColor: 'primary' | 'secondary' = 'primary';

  /**
   * Loading Text Color 'primary' or 'secondary' (default: 'primary')
   */
  @Prop() loadingTextColor: 'primary' | 'secondary' = 'primary';

  /**
   * The image to display while loading
   */
  @Prop() image: string;

  /**
   * The image to display while loading when dark mode is active. Falls back to `image` if not provided.
   */
  @Prop() imageDark?: string;

  /**
   * The default or home route, when loading is successfully completed
   */
  @Prop() homeRoute: string = '/stations/default';

  /**
   * The loading text, and what a screen reader announces for the spinner and
   * the progress bar. The texts of the data are not loaded yet on this page.
   */
  @Prop() loadingLabel: string = 'Loading';

  /** The service facade instance */
  @Prop() facade: PageLoadingFacade;

  async componentWillLoad() {
    this.load();
  }

  private async load() {
    this.facade.getMenuService().disable();
    this.progress = 1;

    this.facade.getLoadService().setProgressListener(progress => {
      this.progress = progress / 100;
    });

    const result = await this.facade.getLoadService().load();
    console.log('loading result', result);

    if (result == 'language') {
      this.facade.getRoutingService().replace('/language');
    } else if (result == 'home') {
      const pendingRoute = this.facade.getPendingRoute();
      this.facade.getRoutingService().replace(pendingRoute || this.homeRoute);
    } else if (result == 'pin') {
      this.facade.getRoutingService().replace('/pin');
    } else {
      this.facade.getRoutingService().replace('/error');
    }
  }

  render() {
    return (
      <ion-content>
        <div id="loading">
          <div id="loading-image">
            {this.imageDark !== undefined && this.imageDark !== '' ? (
              [<img class="loading-image-light" src={this.image} alt="" />, <img class="loading-image-dark" src={this.imageDark} alt="" />]
            ) : (
              <img src={this.image} alt="" />
            )}
          </div>
          <div id="loading-info">
            {this.progress >= 1 ? (
              <ion-spinner color={this.spinnerColor} role="progressbar" aria-label={this.loadingLabel}></ion-spinner>
            ) : (
              [
                <ion-text color={this.loadingTextColor}>
                  <h4>
                    {this.loadingLabel} {this.progress >= 1 ? '' : Math.trunc(this.progress * 100) + '%'}
                  </h4>
                </ion-text>,
                <ion-progress-bar color={this.progressBarColor} value={this.progress} aria-label={this.loadingLabel}></ion-progress-bar>,
              ]
            )}
          </div>
        </div>
      </ion-content>
    );
  }
}
