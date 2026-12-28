import { AccessoryImage } from './AccessoryArt';
import { kindOf, catalogue } from './wearables';
import { useId } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Image as Sheet, Defs, ClipPath, Polygon, Rect } from 'react-native-svg';
import { slots, wardrobe, type Item } from './model';
import { s, c, Icon } from './ui';

// Coordinates in the fitting room's two 1254 × 1254 product sheets. Three
// silhouettes need the adjoining sleeves or skirt edges excluded from the frame.
const basics = require('../assets/basics.png');
const pieces = require('../assets/pieces.png');
const frames: Record<string, [number, number, number, number, string?]> = {
  bomber: [5, 10, 335, 365],
  blue: [346, 10, 295, 365],
  green: [645, 10, 300, 365],
  stripe: [947, 10, 306, 365],
  trouser: [66, 392, 230, 606],
  jean: [370, 392, 235, 606],
  sand: [668, 392, 231, 606],
  cargo: [955, 392, 260, 606],
  white: [410, 1010, 420, 244],
  teal: [0, 12, 334, 840, '0,12 305,12 308,410 281,420 334,790 334,852 0,852'],
  rose: [312, 12, 316, 840, '310,12 631,12 631,416 602,480 613,852 338,852 338,490 310,413'],
  ink: [617, 12, 326, 840, '635,12 943,12 943,852 614,852 614,513 635,418'],
  rust: [944, 12, 310, 840],
  gold: [0, 907, 413, 347],
  black: [419, 907, 404, 347],
  tan: [834, 907, 420, 347],
};
export function hasPiece(item: Item) {
  return item.kind === 'Accessory'
    ? kindOf(item) !== 'Other' || !!item.photo
    : item.kind === 'Clothing' && Object.prototype.hasOwnProperty.call(frames, item.style);
}
export function PieceImage({ item, width, height }: { item: Item; width: number; height: number }) {
  const id = 'piece' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (item.photo)
    return (
      <Image
        source={{ uri: item.photo }}
        accessibilityLabel={item.name}
        resizeMode="contain"
        style={{ width, height, borderRadius: 10 }}
      />
    );
  if (item.kind === 'Accessory' && kindOf(item) !== 'Other')
    return <AccessoryImage item={item} width={width} height={height} />;
  if (!hasPiece(item)) return <Icon name="checkroom" color={c.slate} size={30} />;
  const [x, y, w, h, points] = frames[item.style];
  const sheet =
    slots.dress.includes(item.style) || (slots.shoe.includes(item.style) && item.style !== 'white')
      ? pieces
      : basics;
  return (
    <Svg
      width={width}
      height={height}
      viewBox={[x, y, w, h].join(' ')}
      preserveAspectRatio="xMidYMid meet"
    >
      <Defs>
        <ClipPath id={id}>
          {points ? <Polygon points={points} /> : <Rect x={x} y={y} width={w} height={h} />}
        </ClipPath>
      </Defs>
      <Sheet href={sheet} width={1254} height={1254} clipPath={'url(#' + id + ')'} />
    </Svg>
  );
}

export function PieceCard({ item, selected, run }: { item: Item; selected: boolean; run: () => void }) {
  const kind = kindOf(item);
  const shade =
    item.kind === 'Accessory' && kind !== 'Other'
      ? catalogue[kind][1]
      : hasPiece(item)
        ? wardrobe[item.style]?.[3]
        : null;
  const wide =
    item.kind === 'Accessory' || slots.shoe.includes(item.style) || slots.top.includes(item.style);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={item.name}
      onPress={run}
      style={({ pressed }) => [
        s.glass,
        {
          width: 112,
          padding: 7,
          gap: 6,
          borderRadius: 16,
          borderColor: selected ? c.blue : 'white',
          backgroundColor: selected ? '#F5FAFF' : '#FFFFFFB8',
          boxShadow: 'none',
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={[
          s.center,
          { height: wide ? 88 : 116, borderRadius: 11, backgroundColor: 'white', overflow: 'hidden' },
        ]}
        pointerEvents="none"
      >
        <PieceImage
          item={item}
          width={item.kind === 'Accessory' ? 72 : 90}
          height={item.kind === 'Accessory' ? 65 : wide ? 80 : 108}
        />
        {!!shade && (
          <View
            style={{
              position: 'absolute',
              top: 5,
              left: 5,
              width: 13,
              height: 13,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: '#C8D9E9',
              backgroundColor: shade,
            }}
          />
        )}
        {selected && (
          <View
            style={[
              s.center,
              {
                position: 'absolute',
                top: 4,
                right: 4,
                width: 18,
                height: 18,
                borderRadius: 10,
                backgroundColor: c.blue,
              },
            ]}
          >
            <Icon name="check" color="white" size={14} />
          </View>
        )}
      </View>
      <View style={[s.center, { minHeight: 36 }]}>
        <Text style={[s.label, { textAlign: 'center', color: selected ? c.blue : c.ink }]}>
          {item.name}
        </Text>
      </View>
    </Pressable>
  );
}
