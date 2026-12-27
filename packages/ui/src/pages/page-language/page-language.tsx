import { Component, Prop, Host, h } from '@stencil/core';
import { PageLanguageFacade } from '../../contracts';

@Component({
  tag: 'sc-page-language',
  styleUrl: 'page-language.scss',
  shadow: true,
})
export class PageLanguage {
  /** The service facade instance */
  @Prop() facade: PageLanguageFacade;

  async componentDidLoad() {
    this.facade.getMenuService().disable();
  }

  private changeLanguage(languageCode: string) {
    this.facade.changeLanguage(languageCode);
    this.facade.getRoutingService().replace('/');
  }

  private handleChangeLanguage = (e: Event) => {
    const languageCode = (e.currentTarget as HTMLElement).dataset.language;
    if (languageCode !== undefined) {
      this.changeLanguage(languageCode);
    }
  };

  render() {
    const languages = this.facade.getLanguages();

    return (
      <Host>
        <ion-header class="ion-no-border">
          <ion-toolbar></ion-toolbar>
        </ion-header>
        <ion-content>
          {languages.map(language => (
            // each language named in itself, so a screen reader pronounces it in that language
            <ion-button lang={language.language} data-language={language.language} onClick={this.handleChangeLanguage} expand="block" size="large">
              {language.title}
            </ion-button>
          ))}
        </ion-content>
      </Host>
    );
  }
}
