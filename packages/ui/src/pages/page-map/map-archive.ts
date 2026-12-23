import { FetchSource, FileSource, PMTiles, Protocol, RangeResponse, Source } from 'pmtiles';

/**
 * The error FetchSource throws when a response to a range request holds more
 * than the range: the server, or a service worker answering from its cache,
 * sent the whole file.
 */
const isWholeFileResponse = (error: unknown) => error instanceof Error && error.message.includes('HTTP Byte Serving');

/**
 * Reads a PMTiles archive with range requests, and falls back to reading the
 * whole file once where ranges are not served.
 *
 * Range requests fetch only the tiles shown. A service worker answers them from
 * its cache only with a range plugin, and Capacitor's file server may not
 * answer them at all; both then send the whole file, which FetchSource rejects.
 * The file is then fetched once, from the same URL, and read from memory.
 */
export class RangeOrWholeFileSource implements Source {
  protected url: string;
  protected rangeSource: FetchSource;
  protected wholeFile?: Promise<FileSource>;

  constructor(url: string) {
    this.url = url;
    this.rangeSource = new FetchSource(url);
  }

  getKey() {
    return this.url;
  }

  async getBytes(offset: number, length: number, signal?: AbortSignal, etag?: string): Promise<RangeResponse> {
    if (this.wholeFile === undefined) {
      try {
        return await this.rangeSource.getBytes(offset, length, signal, etag);
      } catch (error) {
        if (!isWholeFileResponse(error)) {
          throw error;
        }
        this.wholeFile ??= this.loadWholeFile();
      }
    }

    return (await this.wholeFile).getBytes(offset, length);
  }

  /** Not kept when it fails, so that a later read tries again */
  protected loadWholeFile(): Promise<FileSource> {
    const wholeFile = fetch(this.url)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Bad response code: ${response.status}`);
        }
        return response.blob();
      })
      .then(blob => new FileSource(new File([blob], this.url)));

    wholeFile.catch(() => {
      if (this.wholeFile === wholeFile) {
        this.wholeFile = undefined;
      }
    });

    return wholeFile;
  }
}

let protocol: Protocol | undefined;

/**
 * The pmtiles protocol, created once; maplibre has one protocol registry per page.
 */
export function getMapArchiveProtocol(register: (name: string, protocol: Protocol) => void): Protocol {
  if (protocol === undefined) {
    protocol = new Protocol();
    register('pmtiles', protocol);
  }

  return protocol;
}

/**
 * The archive at the URL, added to the protocol once; a style refers to it as
 * `pmtiles://<url>`.
 *
 * An archive whose header could not be read is replaced: pmtiles keeps the
 * failed read, so a map opened offline, before the file was on the device,
 * would otherwise stay blank until the app restarts.
 */
export async function openMapArchive(mapArchiveProtocol: Protocol, url: string): Promise<PMTiles> {
  const archive = mapArchiveProtocol.get(url);

  if (archive !== undefined) {
    try {
      await archive.getHeader();
      return archive;
    } catch {
      // replaced below
    }
  }

  const replacement = new PMTiles(new RangeOrWholeFileSource(url));
  mapArchiveProtocol.add(replacement);
  return replacement;
}
