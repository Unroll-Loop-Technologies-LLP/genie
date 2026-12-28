import { AccessoriesOnAvatar, detailBox } from './AccessoryArt';
import type { Item } from './model';
import { useId } from 'react';
import Svg, { G, Defs, Image, ClipPath, Path } from 'react-native-svg';
import { slots } from './model';
const sheets = {
  dresses: require('../assets/dresses.png'),
  separates: require('../assets/separates.png'),
};
// Registered coordinates from the Genie fitting room. Draw the shoe and continuous leg first.
const hems: Record<string, string[]> = {
  teal: ['L120 835L55 837Q23 840 0 841L-56 841L-103 840', 'L120 834L55 841Q0 846 -50 844L-103 840'],
  rose: [
    'V820L47 822Q27 828 6 823L-10 822Q-30 829 -51 822L-68 820',
    'V825L43 828Q23 832 5 827L-9 827Q-28 832 -48 828L-68 825',
  ],
  ink: [
    'L99 765L54 762Q36 772 5 765L-12 766Q-30 771 -47 766L-107 769',
    'L99 765L50 771Q28 773 0 770Q-27 775 -57 769L-107 768',
  ],
  rust: [
    'V758L42 754L1 755L-5 748L-12 754L-50 757L-100 757',
    'V764L46 760Q22 766 -1 758L-8 759L-48 763L-100 765',
  ],
  trouser: ['L91 826Q42 840 10 829H-10Q-43 839 -91 825', 'L91 839Q42 851 11 843H-10Q-39 849 -91 839'],
  jean: ['L91 827Q34 843 4 829H-9Q-39 843 -91 827', 'L91 844Q41 861 4 847H-8Q-37 861 -91 844'],
  sand: ['L91 828Q48 840 10 831H-10Q-52 839 -91 832', 'L91 844Q45 856 9 846H-9Q-47 855 -91 843'],
  cargo: ['L91 838Q49 853 9 842H-11Q-44 854 -91 838', 'L91 857Q38 873 7 859H-9Q-39 874 -91 855'],
};

export type Outfit = {
  mode: 'dress' | 'separates';
  top: string;
  bottom: string;
  dress: string;
  shoe: string;
};
export function Avatar({
  state,
  rear = false,
  height = 330,
  accessories = [],
  swapped = [],
  focus,
  children,
}: {
  state: Outfit;
  rear?: boolean;
  height?: number;
  accessories?: Item[];
  swapped?: string[];
  focus?: Item;
  children?: React.ReactNode;
}) {
  const prefix = 'clip' + useId().replace(/[^a-z0-9]/gi, '');
  let n = 0;
  function slice(
    sheet: keyof typeof sheets,
    centre: number,
    offset: number,
    path: string,
    transform?: string,
  ) {
    const id = prefix + 'x' + n++;
    return (
      <G key={id} transform={transform || undefined}>
        <Defs>
          <ClipPath id={id}>
            <Path d={path} />
          </ClipPath>
        </Defs>
        <G clipPath={'url(#' + id + ')'}>
          <Image x={-centre} y={-offset} width={803} height={1958} href={sheets[sheet]} />
        </G>
      </G>
    );
  }
  function legs(shoe: string, rear: boolean, spread: number) {
    const offset = rear ? 978 : 0,
      centre = shoe === 'white' ? 701 : 498,
      gold = shoe === 'gold',
      flats = gold || shoe === 'black';
    const art = [];
    for (const side of [-1, 1]) {
      const a = side < 0 ? -86 : 0,
        b = side < 0 ? 0 : 86;
      const region = (y: number, end: number) => 'M' + a + ' ' + y + 'H' + b + 'V' + end + 'H' + a + 'Z';
      const shift = gold ? (rear ? [2, 1] : [-3, -2]) : rear ? [1, 3] : [2, 2];
      const edge = gold ? 854 : 846;
      art.push(
        <G key={side} transform={'translate(' + side * spread + ' 0)'}>
          {!spread &&
            slice(
              'dresses',
              centre,
              offset,
              region(776, 810),
              'translate(0 809) scale(1 2) translate(0 -809)',
            )}
          {slice('dresses', centre, offset, region(808, flats ? edge + 1 : 942))}
          {flats &&
            slice('dresses', (gold ? 103 : 302) - shift[side < 0 ? 0 : 1], offset, region(edge, 942))}
        </G>,
      );
    }
    return art;
  }
  const dress = slots.dress.indexOf(state.dress);
  const top = slots.top.indexOf(state.top);
  const bottom = slots.bottom.indexOf(state.bottom);
  const off = rear ? 978 : 0;
  const x = [103, 303, 501, 701];
  const hem = hems[state.mode === 'dress' ? state.dress : state.bottom][Number(rear)];
  let art = legs(state.shoe, rear, state.mode === 'dress' ? 0 : 8);
  if (state.mode === 'dress') {
    const dx = [103, 302, 502, 701];
    const sides = [
      'M-103 125H98V580',
      'M-100 125H100V555L88 700H68',
      'M-101 125H99V700',
      'M-97 125H102',
    ];
    const close = ['Z', 'V700H-92V578L-100 560Z', 'V730L-101 690Z', 'V580L-97 565Z'];
    art.push(slice('dresses', dx[dress], off, sides[dress] + hem + close[dress]));
  } else {
    const waist = rear ? [412, 388, 392, 390] : [388, 391, 390, 387];
    const split = waist[top];
    const start = bottom === 0 ? (rear ? 416 : 423) : waist[bottom];
    const shift =
      'translate(0 ' +
      split +
      ') scale(1 ' +
      (849 - split) / (849 - start) +
      ') translate(0 ' +
      -start +
      ')';
    const edge = start - (bottom === 0 ? 1 : 4);
    art.push(
      slice(
        'separates',
        x[bottom],
        off,
        'M-67 ' + edge + 'H67L77 445L97 459V566' + hem + 'L-97 566V459L-77 445Z',
        shift,
      ),
    );
    // Keep the sleeve edge with the top. The jacket also overlaps the waistband.
    const join =
      top === 0 && !rear
        ? 'L65 417L34 421L30 387L-30 387L-34 420L-66 416'
        : 'L60 ' + split + 'Q0 ' + (split + (rear ? -2 : 5)) + ' -60 ' + split;
    const width = top === 0 ? 102 : 99;
    const sleeveL =
      top === 0 ? '-66 ' + split + 'L-75 434L-77 480' : '-63 ' + split + 'L-77 435L-79 480';
    const sleeveR = top === 0 ? '75 480L73 436L65 ' : '78 480L76 436L63 ';
    const outline =
      'M-' +
      width +
      ' 75H' +
      width +
      'V480L' +
      sleeveR +
      (split + 2) +
      join +
      'L' +
      sleeveL +
      'H-' +
      width +
      'Z';
    art.push(slice('separates', x[top], off, outline));
  }
  // Use one face for every combination.
  const head = state.mode === 'dress' ? 'translate(0 56) scale(.925)' : '';
  art.push(slice('separates', 103, off, 'M-64 74H64V192H-64Z', head));
  const scale = state.mode === 'dress' ? 'translate(0 -57) scale(1.06)' : '';

  return (
    <Svg
      width={focus ? height : height * 0.39}
      height={height}
      viewBox={focus ? detailBox(focus, state, swapped.includes(focus.id)) : '-158 60 316 895'}
    >
      <G transform={scale || undefined}>{art}</G>
      {!rear && children}
      {!rear && <AccessoriesOnAvatar items={accessories} state={state} swapped={swapped} />}
    </Svg>
  );
}
