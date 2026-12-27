import { Component, State, Prop, Host, h, Mixin } from '@stencil/core';
import { Asset, Station } from '@smartcompanion/data';
import { formatSeconds, getImageUrls, getMenuButton, label, outputLabel, playerLabels } from '../../utils';
import { audioPlayerComponent } from '../../utils/audio-player-component';
import { PageMultiAudioStationFacade } from '../../contracts';

@Component({
  tag: 'sc-page-multi-audio-station',
  styleUrl: 'page-multi-audio-station.scss',
})
export class PageMultiAudioStation extends Mixin(audioPlayerComponent) {
  @State() station: Station;

  /**
   * Where the back button goes when there is no previous page to return to,
   * e.g. after opening a deep link. Defaults to `/`
   */
  @Prop() defaultBackButtonHref: string | null = null;

  /**
   * If tour id is given, stations are retrieved from specific tour.
   * Tour id 'default' is a placeholder for the default tour id.
   */
  @Prop() tourId: string | null = null;

  /**
   * The ID of the active station to display
   */
  @Prop() stationId: string;

  /**
   * This prop displays a button for switching audio output between speaker and earpiece.
   * This feature is only available on hybrid apps
   */
  @Prop() enableSwitchAudioOutput: boolean = false;

  /**
   * Provides access to all services via the service facade
   */
  @Prop() facade: PageMultiAudioStationFacade;

  async componentWillLoad() {
    await this.facade.getMenuService().enable();
    this.station = await this.facade.getStationService().getStation(this.stationId);
  }

  async componentDidLoad() {
    await this.initAudioPlayer([this.station]);
  }

  async disconnectedCallback() {
    await this.destroyAudioPlayer();
  }

  private handleToggleOutput = () => {
    this.toggleOutput();
  };

  private handleNext = () => {
    this.next();
  };

  private handlePrev = () => {
    this.prev();
  };

  private handlePlayPause = () => {
    this.playPause();
  };

  private handleStartPositionChange = () => {
    this.startPositionChange();
  };

  private handleEndPositionChange = (e: CustomEvent<number>) => {
    this.changePosition(e.detail);
  };

  private handleSelectAudio = (e: Event) => {
    const audioIndex = parseInt((e.currentTarget as HTMLElement).dataset.audioIndex ?? '');
    this.select(audioIndex);
  };

  private handleBack = () => {
    this.facade.getRoutingService().back(this.defaultBackButtonHref || undefined);
  };

  render() {
    return (
      <Host id="multi-audio-station">
        <ion-header>
          <ion-toolbar>
            <ion-buttons slot="start">{getMenuButton(true, this.handleBack)}</ion-buttons>
            <ion-title>
              <div class="station-title">
                <sc-station-icon size="small">{this.station.number}</sc-station-icon>
                <span>{this.station.title}</span>
                <span class="station-subtitle">{this.station.subtitle}</span>
              </div>
            </ion-title>
            <ion-buttons slot="end">
              <ion-button id="click-trigger" aria-label={label(this.facade, 'label-description')}>
                <ion-icon name="ellipsis-vertical" aria-hidden="true"></ion-icon>
              </ion-button>
              <ion-popover trigger="click-trigger" trigger-action="click">
                <ion-content class="ion-padding">
                  <h4>{this.station.title}</h4>
                  <p>{this.station.description}</p>
                </ion-content>
              </ion-popover>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-no-padding">
          {this.enableSwitchAudioOutput && (
            <ion-fab vertical="top" horizontal="end" slot="fixed">
              <ion-fab-button color="primary" size="small" aria-label={outputLabel(this.facade, this.earpiece)} onClick={this.handleToggleOutput}>
                {this.earpiece ? <ion-icon name="volume-medium-outline" aria-hidden="true"></ion-icon> : <ion-icon src="assets/earpiece.svg" aria-hidden="true"></ion-icon>}
              </ion-fab-button>
            </ion-fab>
          )}
          <section id="station">
            <sc-image-slideshow
              images={getImageUrls(this.station)}
              previousLabel={label(this.facade, 'label-previous-image')}
              nextLabel={label(this.facade, 'label-next-image')}
            ></sc-image-slideshow>

            <div id="station-player-controls">
              <sc-player-controls
                {...playerLabels(this.facade)}
                playing={this.playing}
                position={this.position}
                duration={this.duration}
                onNext={this.handleNext}
                onPrev={this.handlePrev}
                onPlayPause={this.handlePlayPause}
                onStartPositionChange={this.handleStartPositionChange}
                onEndPositionChange={this.handleEndPositionChange}
              />
            </div>

            <div class="station-audios">
              <ion-card>
                <ion-list>
                  {(this.station.audios as Asset[]).map((audio, audioIndex) => (
                    <ion-item
                      data-testid={`audio-item-${audioIndex}`}
                      data-audio-index={audioIndex}
                      onClick={this.handleSelectAudio}
                      button
                      detail={false}
                      lines="none"
                      class={this.activeIndex == audioIndex ? 'active' : ''}
                    >
                      <ion-icon slot="start" name="play" aria-hidden="true"></ion-icon>
                      <ion-label>
                        <sc-marquee active={this.playing && this.activeIndex == audioIndex}>{audio.title}</sc-marquee>
                      </ion-label>
                      {audio.duration !== undefined && <p slot="end">{formatSeconds(audio.duration)}</p>}
                    </ion-item>
                  ))}
                </ion-list>
              </ion-card>
            </div>
          </section>
        </ion-content>
      </Host>
    );
  }
}
