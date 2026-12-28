// Render categories double as valid choices when registering a personal accessory.
export const kinds = [
  'Watch',
  'Smartwatch',
  'Chain',
  'Necklace',
  'Ring',
  'Bracelet',
  'Bangles',
  'Earrings',
  'Hat',
  'Cap',
  'Sunglasses',
  'Scarf',
  'Dupatta',
  'Belt',
  'Handbag',
  'Clutch',
  'Other',
] as const;
export type WearKind = (typeof kinds)[number];
export const filters = {
  Watches: ['Watch', 'Smartwatch'],
  Jewellery: ['Chain', 'Necklace', 'Ring', 'Bracelet', 'Bangles', 'Earrings'],
  'Hats & glasses': ['Hat', 'Cap', 'Sunglasses'],
  'Scarves & dupattas': ['Scarf', 'Dupatta'],
  'Bags & belts': ['Belt', 'Handbag', 'Clutch'],
  Other: ['Other'],
} satisfies Record<string, WearKind[]>;
export const catalogue: Record<Exclude<WearKind, 'Other'>, [string, string, string]> = {
  Watch: ['Classic watch', '#99562F', 'Watch case'],
  Smartwatch: ['Smartwatch', '#26262B', 'Watch case'],
  Chain: ['Emerald chain', '#077B66', 'Jewellery box'],
  Necklace: ['Pearl necklace', '#F8F0D3', 'Jewellery box'],
  Ring: ['Diamond ring', '#D6B57D', 'Jewellery box'],
  Bracelet: ['Silver bracelet', '#ABB2C1', 'Jewellery box'],
  Bangles: ['Red bangles', '#A2223D', 'Jewellery box'],
  Earrings: ['Gold jhumkas', '#CE913C', 'Jewellery box'],
  Hat: ['Straw hat', '#D2AC71', 'Top shelf'],
  Cap: ['Navy cap', '#203551', 'Top shelf'],
  Sunglasses: ['Black sunglasses', '#1D2029', 'Dresser'],
  Scarf: ['Silk scarf', '#C33836', 'Scarf rail'],
  Dupatta: ['Rose dupatta', '#E78398', 'Scarf rail'],
  Belt: ['Black belt', '#292931', 'Belt rack'],
  Handbag: ['Tan handbag', '#A35A2C', 'Bag shelf'],
  Clutch: ['Gold clutch', '#C59440', 'Bag shelf'],
};
export const kindOf = (item: { wearType?: WearKind }) => item.wearType ?? 'Other';
export function zone(k: WearKind) {
  switch (k) {
    case 'Smartwatch':
      return 'Watch';
    case 'Cap':
      return 'Hat';
    case 'Necklace':
      return 'Chain';
    case 'Clutch':
      return 'Handbag';
    default:
      return k;
  }
}
export const flippable = (k: WearKind) =>
  ['Watch', 'Bracelet', 'Bangles', 'Ring', 'Dupatta', 'Handbag', 'Other'].includes(zone(k));

export const placements = [
  'Chest',
  'Hair',
  'Forehead',
  'Nose',
  'Ear',
  'Neck',
  'Shoulder',
  'Upper arm',
  'Waist',
  'Wrist',
  'Finger',
  'Ankle',
  'Foot',
] as const;
export const wearSizes = ['Small', 'Medium', 'Large'] as const;
