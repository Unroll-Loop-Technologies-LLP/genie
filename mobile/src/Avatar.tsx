import { AccessoriesOnAvatar, detailBox } from './AccessoryArt';
import type { Item } from './model';
import { Image, View } from 'react-native';
import Svg from 'react-native-svg';
import { layers } from './layers';
import { Face, useProfile } from './AvatarContext';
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
  const { profile, dimensions } = useProfile();
  const side = rear ? 'back' : 'front';
  const prefix = profile.sex + '-' + profile.shape + '-' + side + '-';
  const names = [
    side + '-' + (state.mode === 'dress' ? 'dress' : 'pants') + '-' + state.shoe,
    ...(state.mode === 'dress' ? [prefix + state.dress] : [prefix + state.bottom, prefix + state.top]),
  ];
  const box = focus
    ? detailBox(focus, state, swapped.includes(focus.id), dimensions)
    : '-158 60 316 895';
  const [vx, vy, vw, vh] = box.split(' ').map(Number);
  const width = focus ? height : height * 0.39;
  const unit = height / vh;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          width: 316 * unit,
          height: 895 * unit,
          left: (width - vw * unit) / 2 + (-158 - vx) * unit,
          top: (60 - vy) * unit,
        }}
      >
        {names.map((key, i) => (
          <Image
            key={i}
            source={layers[key]}
            resizeMode="stretch"
            fadeDuration={0}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
        ))}
        {!rear && profile.face && (
          <View style={{ position: 'absolute', left: 129 * unit, top: 50 * unit }}>
            <Face face={profile.face} width={60 * unit} />
          </View>
        )}
      </View>
      {!rear && (
        <Svg width={width} height={height} viewBox={box}>
          {children}
          <AccessoriesOnAvatar items={accessories} state={state} swapped={swapped} />
        </Svg>
      )}
    </View>
  );
}
