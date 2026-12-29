import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { Image, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dimensionsByShape from './fit.json';
export type Sex = keyof typeof dimensionsByShape;
export type Shape = keyof typeof dimensionsByShape.Female;
export type Crop = { uri: string; zoom: number; x: number; y: number };
export type Profile = { sex: Sex; shape: Shape; face?: Crop };
const key = 'genie.avatar.v1';
const initial: Profile = { sex: 'Female', shape: 'Regular' };
let session: Profile | undefined;
const ProfileContext = createContext({ profile: initial, save: (_p: Profile) => {} });
export function useProfile() {
  const value = useContext(ProfileContext);
  const { sex, shape } = value.profile;
  return { ...value, dimensions: dimensionsByShape[sex][shape] };
}
export function AvatarProvider({ children }: { children: ReactNode }) {
  const [profile, set] = useState(session ?? initial);
  useEffect(() => {
    let active = true;
    if (!session)
      AsyncStorage.getItem(key)
        .then((raw) => {
          if (!active || !raw || session) return;
          const { sex, shape } = JSON.parse(raw);
          if (
            Object.prototype.hasOwnProperty.call(dimensionsByShape, sex) &&
            Object.prototype.hasOwnProperty.call(dimensionsByShape.Female, shape)
          )
            set({ sex, shape });
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  function save(p: Profile) {
    session = p;
    set(p);
    // Persist only the two settings. A portrait never enters the inventory, sync or backups.
    void AsyncStorage.setItem(key, JSON.stringify({ sex: p.sex, shape: p.shape })).catch(() => {});
  }
  return <ProfileContext.Provider value={{ profile, save }}>{children}</ProfileContext.Provider>;
}

export function Face({ face, width }: { face: Crop; width: number }) {
  const h = width * 1.3,
    size = h * face.zoom;
  return (
    <View style={{ width, height: h, borderRadius: width / 2, overflow: 'hidden' }}>
      <Image
        source={{ uri: face.uri }}
        resizeMode="cover"
        fadeDuration={0}
        style={{
          position: 'absolute',
          width: size,
          height: size,
          left: (width - size) / 2 + face.x * h,
          top: (h - size) / 2 + face.y * h,
        }}
      />
    </View>
  );
}
