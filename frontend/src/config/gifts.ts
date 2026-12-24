/**
 * Phase 1 architecture for exactly 10 mystery gift slots.
 * Individual gift content, images, GIFs, videos, and songs remain intentionally empty
 * until Phase 2 assets are supplied.
 */

export type GiftId =
  | 'gift_01'
  | 'gift_02'
  | 'gift_03'
  | 'gift_04'
  | 'gift_05'
  | 'gift_06'
  | 'gift_07'
  | 'gift_08'
  | 'gift_09'
  | 'gift_10';

export interface GiftConfigEntry {
  id: GiftId;
  number: string;
  title: string | null;
  description: string | null;
  image: string | null;
  gif: string | null;
  audio: string | null;
  video: string | null;
  customComponent: string | null;
  isConfigured: boolean;
}

export type GiftBoxShape = 'cube' | 'tall' | 'wide' | 'hatbox' | 'boutique' | 'monolith';
export type GiftFabricTexture = 'velvet' | 'matte' | 'linen' | 'foil' | 'pearl';

export interface GiftWrappingVisual {
  id: GiftId;
  number: string;
  slotIndex: number;
  label: string;
  wrapBase: string;
  wrapLight: string;
  wrapDark: string;
  ribbonBase: string;
  ribbonLight: string;
  ribbonDark: string;
  metalness: number;
  roughness: number;
  ribbonMetalness: number;
  ribbonRoughness: number;
  texture: GiftFabricTexture;
  shape: GiftBoxShape;
  dims: [number, number, number]; // [width, bodyHeight, depth] in 3D world units
}

export const GIFTS_CONFIG: readonly GiftConfigEntry[] = [
  { id: 'gift_01', number: '01', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_02', number: '02', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_03', number: '03', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_04', number: '04', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_05', number: '05', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_06', number: '06', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_07', number: '07', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_08', number: '08', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_09', number: '09', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
  { id: 'gift_10', number: '10', title: null, description: null, image: null, gif: null, audio: null, video: null, customComponent: null, isConfigured: false },
];

export const GIFT_WRAPPINGS: readonly GiftWrappingVisual[] = [
  {
    id: 'gift_01',
    number: '01',
    slotIndex: 0,
    label: 'Gift 01',
    wrapBase: '#6D1828',
    wrapLight: '#8E2538',
    wrapDark: '#3E0B15',
    ribbonBase: '#D4AF75',
    ribbonLight: '#EFE0BD',
    ribbonDark: '#8E6F3A',
    metalness: 0.08,
    roughness: 0.86,
    ribbonMetalness: 0.62,
    ribbonRoughness: 0.28,
    texture: 'velvet',
    shape: 'cube',
    dims: [0.84, 0.68, 0.84],
  },
  {
    id: 'gift_02',
    number: '02',
    slotIndex: 1,
    label: 'Gift 02',
    wrapBase: '#12372A',
    wrapLight: '#1E5240',
    wrapDark: '#081D16',
    ribbonBase: '#E2CCA2',
    ribbonLight: '#F7EFE0',
    ribbonDark: '#A0885B',
    metalness: 0.05,
    roughness: 0.78,
    ribbonMetalness: 0.42,
    ribbonRoughness: 0.34,
    texture: 'matte',
    shape: 'tall',
    dims: [0.68, 0.92, 0.68],
  },
  {
    id: 'gift_03',
    number: '03',
    slotIndex: 2,
    label: 'Gift 03',
    wrapBase: '#10213A',
    wrapLight: '#1D375E',
    wrapDark: '#071120',
    ribbonBase: '#CBD4DF',
    ribbonLight: '#F2F6FA',
    ribbonDark: '#7C8B9B',
    metalness: 0.14,
    roughness: 0.62,
    ribbonMetalness: 0.78,
    ribbonRoughness: 0.22,
    texture: 'matte',
    shape: 'wide',
    dims: [1.02, 0.48, 0.72],
  },
  {
    id: 'gift_04',
    number: '04',
    slotIndex: 3,
    label: 'Gift 04',
    wrapBase: '#EFE7DA',
    wrapLight: '#FAF6F0',
    wrapDark: '#C9BEA9',
    ribbonBase: '#781C2D',
    ribbonLight: '#9F2B41',
    ribbonDark: '#470D19',
    metalness: 0.04,
    roughness: 0.88,
    ribbonMetalness: 0.28,
    ribbonRoughness: 0.38,
    texture: 'linen',
    shape: 'hatbox',
    dims: [0.84, 0.64, 0.84],
  },
  {
    id: 'gift_05',
    number: '05',
    slotIndex: 4,
    label: 'Gift 05',
    wrapBase: '#C8A366',
    wrapLight: '#E8D3AA',
    wrapDark: '#866632',
    ribbonBase: '#F5EFE5',
    ribbonLight: '#FFFFFF',
    ribbonDark: '#CFC3AE',
    metalness: 0.74,
    roughness: 0.28,
    ribbonMetalness: 0.18,
    ribbonRoughness: 0.42,
    texture: 'foil',
    shape: 'boutique',
    dims: [0.92, 0.56, 0.78],
  },
  {
    id: 'gift_06',
    number: '06',
    slotIndex: 5,
    label: 'Gift 06',
    wrapBase: '#0E4030',
    wrapLight: '#18634B',
    wrapDark: '#06241B',
    ribbonBase: '#D9B67A',
    ribbonLight: '#F3E3BE',
    ribbonDark: '#8D6E39',
    metalness: 0.18,
    roughness: 0.56,
    ribbonMetalness: 0.84,
    ribbonRoughness: 0.2,
    texture: 'velvet',
    shape: 'cube',
    dims: [0.78, 0.74, 0.78],
  },
  {
    id: 'gift_07',
    number: '07',
    slotIndex: 6,
    label: 'Gift 07',
    wrapBase: '#591522',
    wrapLight: '#7D2234',
    wrapDark: '#300912',
    ribbonBase: '#F2EADE',
    ribbonLight: '#FFFFFF',
    ribbonDark: '#C4B7A2',
    metalness: 0.08,
    roughness: 0.84,
    ribbonMetalness: 0.22,
    ribbonRoughness: 0.36,
    texture: 'velvet',
    shape: 'monolith',
    dims: [0.64, 0.98, 0.64],
  },
  {
    id: 'gift_08',
    number: '08',
    slotIndex: 7,
    label: 'Gift 08',
    wrapBase: '#E9EEF2',
    wrapLight: '#FFFFFF',
    wrapDark: '#BFC9D4',
    ribbonBase: '#BAC5D1',
    ribbonLight: '#EDF2F7',
    ribbonDark: '#788594',
    metalness: 0.28,
    roughness: 0.34,
    ribbonMetalness: 0.8,
    ribbonRoughness: 0.2,
    texture: 'pearl',
    shape: 'hatbox',
    dims: [0.78, 0.58, 0.78],
  },
  {
    id: 'gift_09',
    number: '09',
    slotIndex: 8,
    label: 'Gift 09',
    wrapBase: '#20242C',
    wrapLight: '#363C49',
    wrapDark: '#101318',
    ribbonBase: '#D4AF75',
    ribbonLight: '#EFE0BD',
    ribbonDark: '#876A37',
    metalness: 0.12,
    roughness: 0.82,
    ribbonMetalness: 0.78,
    ribbonRoughness: 0.24,
    texture: 'velvet',
    shape: 'wide',
    dims: [0.98, 0.52, 0.74],
  },
  {
    id: 'gift_10',
    number: '10',
    slotIndex: 9,
    label: 'Gift 10',
    wrapBase: '#163266',
    wrapLight: '#244A8E',
    wrapDark: '#0B1B3B',
    ribbonBase: '#E8D3AA',
    ribbonLight: '#FAF1DF',
    ribbonDark: '#A08657',
    metalness: 0.16,
    roughness: 0.66,
    ribbonMetalness: 0.68,
    ribbonRoughness: 0.26,
    texture: 'linen',
    shape: 'tall',
    dims: [0.72, 0.84, 0.72],
  },
];

export const GIFT_WRAPPING_MAP: Record<GiftId, GiftWrappingVisual> = GIFT_WRAPPINGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GiftId, GiftWrappingVisual>
);
