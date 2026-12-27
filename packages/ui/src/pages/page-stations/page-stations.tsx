import { Component, h, State, Prop, Host, Mixin } from '@stencil/core';
import { Swiper } from 'swiper';
import { Station } from '@smartcompanion/data';
import { AudioPlayerUpdate, PageStationFacade } from '../../contracts';
import { getImageUrl, getSortedStations, label, outputLabel, playerLabels } from '../../utils';
import { audioPlayerComponent } from '../../utils/audio-player-component';

@Component({
  tag: 'sc-page-stations',
  styleUrl: 'page-stations.scss',
})
export class PageStations extends Mixin(audioPlayerComponent) {
  protected playerList: Swiper;
  protected restartPlaying = false;

  @State() stations: Array<Station> = [];

  /**
   * If tour id is given, stations are retrieved from specific tour.
   * Tour id 'default' is a placeholder for the default tour id.
   */
  @Prop() tourId: string | null = null;

  /**
   * The ID of the initial active station to display, if set to null, the first station will be displayed
   */
  @Prop() stationId: string | null = null;

  /**
   * This prop displays a button for switching audio output between speaker and earpiece.
   * This feature is only available on hybrid apps
   */
  @Prop() enableSwitchAudioOutput: boolean = false;

  /**
   * Provides access to all services via the service facade
   */
  @Prop() facade: PageStationFacade;

  async componentWillLoad() {
    this.facade.getMenuService().enable();
    this.stations = await getSortedStations(this.facade, this.tourId);

    // The player's index counts audios: a station with several has several, one without audio
    // none. The page's activeIndex counts stations, so it is set here and from now on mapped
    // through the station id of what the player reports
    const activeIndex = Math.max(
      this.stations.findIndex(station => station.id == this.stationId),
      0,
    );
    this.setAudioIndexByStationId(this.stations[activeIndex]?.id, this.stations);
    this.activeIndex = activeIndex;
  }

  async componentDidLoad() {
    this.playerList = new Swiper('#player-list', {
      direction: 'vertical',
      slidesPerView: 'auto',
      allowTouchMove: true,
    });

    await this.initAudioPlayer(this.stations);
    this.playerList.slideTo(this.activeIndex);
  }

  async disconnectedCallback() {
    this.destroyAudioPlayer();
  }

  /**
   * The page's activeIndex is the index of the active station in the list,
   * which is not its index in the player
   */
  // eslint-disable-next-line stencil/own-methods-must-be-private -- overrides the public method of audioPlayerComponent
  onAudioIndexChange(audioIndex: number) {
    const stationId = this.facade.getAudioPlayerService().getStationId(audioIndex);
    const stationIndex = this.stations.findIndex(station => station.id == stationId);
    if (stationIndex >= 0) {
      this.activeIndex = stationIndex;
    }
  }

  // eslint-disable-next-line stencil/own-methods-must-be-private -- overrides the public method of audioPlayerComponent
  async onSkip(_update: AudioPlayerUpdate) {
    this.playerList?.slideTo(this.activeIndex);
  }

  // eslint-disable-next-line stencil/own-methods-must-be-private -- overrides the public method of audioPlayerComponent
  async onCompleted(_update: AudioPlayerUpdate) {
    await this.next();
  }

  // eslint-disable-next-line stencil/own-methods-must-be-private -- overrides the public method of audioPlayerComponent
  async onCollected(_update: AudioPlayerUpdate, updatedStation: Station) {
    this.stations = this.stations.map(s => (s.id === updatedStation.id ? updatedStation : s));
  }

  private hasAudio(index: number) {
    return this.stations[index]?.audios?.length > 0;
  }

  /**
   * Selects the audio at the given index in the player, which then reports its station as active
   */
  private async selectAudio(audioIndex: number) {
    if (audioIndex >= 0) {
      await this.select(audioIndex);
    }
  }

  /**
   * A station without audio has no item in the player to select, so the page
   * activates it itself, and pauses the audio of the station it leaves
   */
  private async selectStationWithoutAudio(index: number) {
    this.activeIndex = index;
    this.playerList?.slideTo(index);
    if (this.playing) {
      await this.pause();
    }
  }

  private openMenu = () => {
    this.facade.getMenuService().open();
  };

  private handleToggleOutput = () => {
    this.toggleOutput();
  };

  private handleNext = () => {
    if (this.hasAudio(this.activeIndex)) {
      this.next();
    } else {
      this.selectAudio(this.facade.getAudioPlayerService().getNextIndexByStationId(this.stations[this.activeIndex].id, this.stations));
    }
  };

  private handlePrev = () => {
    if (this.hasAudio(this.activeIndex)) {
      this.prev();
    } else {
      this.selectAudio(this.facade.getAudioPlayerService().getPrevIndexByStationId(this.stations[this.activeIndex].id, this.stations));
    }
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

  private handleSelect = (e: Event) => {
    const index = parseInt((e.currentTarget as HTMLElement).dataset.index ?? '');
    if (this.hasAudio(index)) {
      this.selectAudio(this.facade.getAudioPlayerService().getIndexByStationId(this.stations[index].id));
    } else {
      this.selectStationWithoutAudio(index);
    }
  };

  render() {
    const hasAudio = this.hasAudio(this.activeIndex);

    return (
      <Host>
        <ion-header class="ion-no-border">
          <ion-toolbar class="ion-hide-md-up">
            <ion-buttons slot="start">
              <ion-fab-button color="light" size="small" aria-label={label(this.facade, 'label-menu')} onClick={this.openMenu}>
                <ion-icon color="primary" name="menu-outline" aria-hidden="true"></ion-icon>
              </ion-fab-button>
            </ion-buttons>
            <ion-buttons slot="end">
              {this.enableSwitchAudioOutput && (
                <ion-fab-button color="light" size="small" aria-label={outputLabel(this.facade, this.earpiece)} onClick={this.handleToggleOutput}>
                  {this.earpiece ? (
                    <ion-icon color="primary" name="volume-medium-outline" aria-hidden="true"></ion-icon>
                  ) : (
                    <ion-icon color="primary" src="assets/earpiece.svg" aria-hidden="true"></ion-icon>
                  )}
                </ion-fab-button>
              )}
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content id="home" fullscreen={true}>
          <div id="player-main">
            <div id="player-image">
              <img src={getImageUrl(this.stations[this.activeIndex])} />
            </div>
            <div id="player">
              <sc-player-controls
                {...playerLabels(this.facade)}
                playing={this.playing}
                position={hasAudio ? this.position : 0}
                duration={hasAudio ? this.duration : 0}
                disabled={!hasAudio}
                onNext={this.handleNext}
                onPrev={this.handlePrev}
                onPlayPause={this.handlePlayPause}
                onStartPositionChange={this.handleStartPositionChange}
                onEndPositionChange={this.handleEndPositionChange}
              />
            </div>
            <div id="player-list" class="swiper">
              <div class="swiper-wrapper">
                {this.stations.map((station, index) => (
                  <div data-testid={`player-list-item-${index}`} class={this.activeIndex == index ? 'swiper-slide active' : 'swiper-slide'}>
                    <ion-card button data-index={index} onClick={this.handleSelect}>
                      <div class="card-content">
                        {/* the second image, or the first for a station that has one */}
                        <img src={getImageUrl(station, 1)} />
                        <div class="card-content-text">
                          <sc-station-icon collectedPercent={(station.collectedPercentage ?? 0) * 100}>{station.number}</sc-station-icon>
                          {station.subtitle && <p class="subtitle">{station.subtitle}</p>}
                          <p class="title">{station.title}</p>
                        </div>
                      </div>
                    </ion-card>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ion-content>
      </Host>
    );
  }
}
