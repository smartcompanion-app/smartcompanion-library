/**
 * Encodes small Mapbox Vector Tiles (v2) for tests, in the layers of
 * Protomaps' basemap. See https://github.com/mapbox/vector-tile-spec/tree/master/2.1
 */

export const EXTENT = 4096;

type Value = string | number;

export interface VectorFeature {
  type: 'point' | 'polygon';
  /** Tile coordinates, 0 to EXTENT; a polygon is one ring, clockwise on screen */
  points: Array<[number, number]>;
  properties?: Record<string, Value>;
}

export interface VectorLayer {
  name: string;
  features: VectorFeature[];
}

const varint = (value: number): number[] => {
  const bytes: number[] = [];
  while (value >= 0x80) {
    bytes.push((value % 0x80) | 0x80);
    value = Math.floor(value / 0x80);
  }
  bytes.push(value);
  return bytes;
};

const zigzag = (n: number) => (n << 1) ^ (n >> 31);

const key = (field: number, wireType: number) => varint((field << 3) | wireType);

const lengthDelimited = (field: number, bytes: number[]) => [...key(field, 2), ...varint(bytes.length), ...bytes];

const text = (field: number, value: string) => lengthDelimited(field, [...new TextEncoder().encode(value)]);

const varintField = (field: number, value: number) => [...key(field, 0), ...varint(value)];

const packed = (field: number, values: number[]) => lengthDelimited(field, values.flatMap(varint));

const command = (id: number, count: number) => (id & 0x7) | (count << 3);

function geometry({ type, points }: VectorFeature): number[] {
  const out: number[] = [];
  let [cx, cy] = [0, 0];
  const moveBy = ([x, y]: [number, number]) => {
    out.push(zigzag(x - cx), zigzag(y - cy));
    [cx, cy] = [x, y];
  };

  out.push(command(1, 1));
  moveBy(points[0]);
  if (type === 'polygon') {
    out.push(command(2, points.length - 1));
    points.slice(1).forEach(moveBy);
    out.push(command(7, 1));
  }
  return out;
}

function layer({ name, features }: VectorLayer): number[] {
  const keys: string[] = [];
  const values: Value[] = [];
  const index = <T>(list: T[], item: T) => (list.includes(item) ? list.indexOf(item) : list.push(item) - 1);

  const encodedFeatures = features.map((feature, i) => {
    const tags = Object.entries(feature.properties ?? {}).flatMap(([k, v]) => [index(keys, k), index(values, v)]);
    return lengthDelimited(2, [
      ...varintField(1, i + 1),
      ...(tags.length > 0 ? packed(2, tags) : []),
      ...varintField(3, feature.type === 'point' ? 1 : 3),
      ...packed(4, geometry(feature)),
    ]);
  });

  return lengthDelimited(3, [
    ...varintField(15, 2),
    ...text(1, name),
    ...encodedFeatures.flat(),
    ...keys.flatMap(k => text(3, k)),
    // strings as string_value, numbers as uint_value
    ...values.flatMap(v => lengthDelimited(4, typeof v === 'string' ? text(1, v) : varintField(5, v))),
    ...varintField(5, EXTENT),
  ]);
}

export function encodeVectorTile(layers: VectorLayer[]): Uint8Array {
  return Uint8Array.from(layers.flatMap(layer));
}

/** A polygon covering the whole tile, with a margin so no seams show between tiles */
export const wholeTile = (margin = 64): Array<[number, number]> => [
  [-margin, -margin],
  [EXTENT + margin, -margin],
  [EXTENT + margin, EXTENT + margin],
  [-margin, EXTENT + margin],
];
