import { Component, h, Prop } from '@stencil/core';
import { PageErrorFacade } from '../../contracts';

@Component({
  tag: 'sc-page-error',
  styleUrl: 'page-error.scss',
  shadow: true,
})
export class PageError {
  /** The service facade instance */
  @Prop() facade: PageErrorFacade;

  async componentDidLoad() {
    this.facade.getMenuService().disable();
  }

  private tryAgain = () => {
    this.facade.getRoutingService().replace('/');
  };

  render() {
    return (
      <ion-content>
        <div id="error-page">
          <div id="error-page-icon">
            <ion-icon name="radio-outline" aria-hidden="true"></ion-icon>
          </div>
          <div>
            <ion-text>
              <h4>{this.facade.__('no-internet')}</h4>
            </ion-text>
          </div>
          <div>
            <ion-button onClick={this.tryAgain}>
              <ion-icon slot="start" name="refresh-circle" aria-hidden="true"></ion-icon>
              {this.facade.__('try-again')}
            </ion-button>
          </div>
        </div>
      </ion-content>
    );
  }
}
