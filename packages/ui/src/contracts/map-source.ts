import { ResolvedGuideMap } from '@smartcompanion/data';

/**
 * Map access as needed by page-map, structurally satisfied by
 * the MapService of @smartcompanion/data.
 */
export interface MapSource {
  getMap(): Promise<ResolvedGuideMap | null>;
}
