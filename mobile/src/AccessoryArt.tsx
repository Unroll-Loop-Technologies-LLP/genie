import { useProfile } from './AvatarContext';
import { useId } from 'react';
import Svg, { ClipPath, Defs, G, Image, Rect } from 'react-native-svg';
import type { Item } from './model';
import { kindOf, zone, type WearKind } from './wearables';
import type { Outfit } from './Avatar';
const sheet = require('../assets/accessories.png');
type Frame = [number, number, number, number];
const frames: Record<Exclude<WearKind, 'Other'>, Frame> = {
  Hat: [6, 72, 307, 193],
  Cap: [350, 34, 245, 249],
  Sunglasses: [636, 113, 296, 115],
  Earrings: [958, 44, 277, 225],
  Chain: [39, 327, 238, 287],
  Necklace: [343, 327, 253, 274],
  Watch: [704, 322, 163, 293],
  Bracelet: [942, 394, 301, 147],
  Ring: [22, 697, 270, 142],
  Bangles: [331, 672, 278, 193],
  Belt: [632, 732, 304, 76],
  Clutch: [944, 658, 305, 205],
  Scarf: [62, 921, 197, 321],
  Dupatta: [410, 903, 124, 344],
  Handbag: [630, 925, 298, 301],
  Smartwatch: [1010, 926, 172, 305],
};
function sprite(kind: WearKind): Frame {
  return kind === 'Other' ? [0, 0, 1, 1] : frames[kind];
}
// Render an isolated area of the local catalogue in the avatar's coordinate system.
function Cutout({ box, width, height }: { box: Frame; width: number; height: number }) {
  const id = 'acc' + useId().replace(/[^a-z0-9]/gi, '');
  const [x, y, w, h] = box;
  return (
    <G transform={'scale(' + width / w + ' ' + height / h + ')'}>
      <Defs>
        <ClipPath id={id}>
          <Rect width={w} height={h} />
        </ClipPath>
      </Defs>
      <G clipPath={'url(#' + id + ')'}>
        <Image href={sheet} x={-x} y={-y} width={1254} height={1254} />
      </G>
    </G>
  );
}
export function AccessoryImage({ item, width, height }: { item: Item; width: number; height: number }) {
  const box = sprite(kindOf(item));
  return (
    <Svg width={width} height={height} viewBox={'0 0 ' + box[2] + ' ' + box[3]}>
      <Cutout box={box} width={box[2]} height={box[3]} />
    </Svg>
  );
}
type Fit = { x: number; y: number; w: number; h: number; rotation: number };
function fit(item: Item, outfit: Outfit, swapped: boolean, dimensions: number[]): Fit {
  const dress = outfit.mode === 'dress',
    rose = dress && outfit.dress === 'rose';
  const side = swapped ? -1 : 1;
  const wrist = rose ? 86 : dress ? 89 : 87;
  const spot = (x: number, y: number, w: number, h: number, rotation = 0) => {
    const [shoulder, waist, hip] = dimensions;
    const scale = kindOf(item) === 'Belt' ? waist : y < 200 ? 1 : y < 340 ? shoulder : hip;
    return { x: x * scale, y, w: w * (Math.abs(x) > 60 ? Math.sqrt(scale) : scale), h, rotation };
  };
  switch (kindOf(item)) {
    case 'Hat':
      return spot(2, 103, 148, 60);
    case 'Cap':
      return spot(2, 104, 90, 59);
    case 'Sunglasses':
      return spot(2, 143, 78, 29);
    case 'Earrings':
      return spot(2, 177, 83, 26);
    case 'Chain':
      return spot(2, 246, 64, 91);
    case 'Necklace':
      return spot(2, 229, 64, 55);
    case 'Scarf':
      return spot(1, 269, 92, 145);
    case 'Dupatta':
      return spot(-side * 38, 417, 62, 416, side * -2);
    case 'Watch':
    case 'Smartwatch':
      return spot(side * wrist, rose ? 468 : 478, 16, 29, 90);
    case 'Bracelet':
      return spot(-side * wrist, rose ? 469 : 478, 28, 11);
    case 'Bangles':
      return spot(-side * wrist, rose ? 483 : 490, 30, 15);
    case 'Ring':
      return spot(-side * (rose ? 87 : dress ? 93 : 90), dress ? 527 : 516, 9, 6, side * -12);
    case 'Belt':
      return spot(0, dress ? 350 : 391, dress ? 110 : 123, 19);
    case 'Clutch':
      return spot(side * 94, 524, 100, 60, side * 12);
    case 'Handbag':
      return spot(side * 103, 582, 113, 113, side * 5);
    case 'Other': {
      const points: Record<NonNullable<Item['placement']>, [number, number, number]> = {
        Chest: [47, 264, 32],
        Hair: [29, 108, 36],
        Forehead: [5, 131, 10],
        Nose: [5, 155, 9],
        Ear: [36, 165, 19],
        Neck: [10, 207, 31],
        Shoulder: [55, 225, 36],
        'Upper arm': [72, 314, 35],
        Waist: [42, dress ? 350 : 391, 44],
        Wrist: [wrist, rose ? 468 : 478, 30],
        Finger: [rose ? 87 : dress ? 93 : 90, dress ? 527 : 516, 10],
        Ankle: [dress ? 24 : 31, 858, 34],
        Foot: [dress ? 25 : 32, 903, 38],
      };
      const [x, y, base] = points[item.placement ?? 'Chest'];
      const size = base * { Small: 0.65, Medium: 1, Large: 1.55 }[item.wearSize ?? 'Medium'];
      return spot(side * x, y, size, size);
    }
  }
}
export function detailBox(item: Item, state: Outfit, swapped: boolean, dimensions: number[]) {
  const { x, y, w, h } = fit(item, state, swapped, dimensions);
  if (kindOf(item) === 'Hat' || kindOf(item) === 'Cap') return '-102 52 208 208';
  const size = Math.max(76, w * 1.8, h * 1.25);
  return [x - size / 2, y - size / 2, size, size].join(' ');
}
function Overlay({ item, state, swapped }: { item: Item; state: Outfit; swapped: boolean }) {
  const kind = kindOf(item);
  const { dimensions } = useProfile();
  const { x, y, w, h, rotation } = fit(item, state, swapped, dimensions);
  const box = sprite(kind);
  return (
    <G
      transform={
        'translate(' +
        x +
        ' ' +
        y +
        ') rotate(' +
        rotation +
        ') translate(' +
        -w / 2 +
        ' ' +
        -h / 2 +
        ')'
      }
    >
      {item.photo ? (
        <Image
          href={{ uri: item.photo }}
          width={w}
          height={h}
          preserveAspectRatio={kind === 'Other' ? 'xMidYMid meet' : 'none'}
        />
      ) : kind === 'Earrings' ? (
        <>
          <Cutout box={[958, 44, 138, 225]} width={16} height={h} />
          <G transform={'translate(' + (w - 16) + ' 0)'}>
            <Cutout box={[1096, 44, 139, 225]} width={16} height={h} />
          </G>
        </>
      ) : kind !== 'Other' ? (
        <Cutout box={box} width={w} height={h} />
      ) : null}
    </G>
  );
}
const order = [
  'Belt',
  'Chain',
  'Dupatta',
  'Scarf',
  'Hat',
  'Earrings',
  'Sunglasses',
  'Bracelet',
  'Bangles',
  'Watch',
  'Ring',
  'Handbag',
  'Other',
];
export function AccessoriesOnAvatar({
  items,
  state,
  swapped,
}: {
  items: Item[];
  state: Outfit;
  swapped: string[];
}) {
  const depth = (item: Item) => order.indexOf(zone(kindOf(item)));
  return (
    <>
      {[...items]
        .sort((a, b) => depth(a) - depth(b))
        .map((item) => (
          <Overlay key={item.id} state={state} item={item} swapped={swapped.includes(item.id)} />
        ))}
    </>
  );
}
