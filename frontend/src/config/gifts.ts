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
  title: string | null;
  description: string | null;
  coverImage: string | null;
  audioFile: string | null;
  gifFile: string | null;
  videoFile: string | null;
  customComponent: string | null;
  isConfigured: boolean;
}

export interface GiftWrappingVisual {
  id: GiftId;
  slotIndex: number;
  label: string;
  wrapBase: string;
  wrapLight: string;
  wrapDark: string;
  ribbonBase: string;
  ribbonLight: string;
  ribbonDark: string;
  accentDot: string;
  hasPattern: 'stripes' | 'dots' | 'diamond' | 'foil' | 'none';
}

export const GIFTS_CONFIG: readonly GiftConfigEntry[] = [
  { id: 'gift_01', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_02', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_03', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_04', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_05', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_06', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_07', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_08', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_09', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
  { id: 'gift_10', title: null, description: null, coverImage: null, audioFile: null, gifFile: null, videoFile: null, customComponent: null, isConfigured: false },
];

export const GIFT_WRAPPINGS: readonly GiftWrappingVisual[] = [
  {
    id: 'gift_01',
    slotIndex: 0,
    label: 'Gift 01',
    wrapBase: '#C62838',
    wrapLight: '#E54B59',
    wrapDark: '#7F1522',
    ribbonBase: '#E9C46A',
    ribbonLight: '#F9E6AC',
    ribbonDark: '#A87D28',
    accentDot: '#F4D58D',
    hasPattern: 'diamond',
  },
  {
    id: 'gift_02',
    slotIndex: 1,
    label: 'Gift 02',
    wrapBase: '#186047',
    wrapLight: '#288765',
    wrapDark: '#0D3829',
    ribbonBase: '#F7EFE0',
    ribbonLight: '#FFFFFF',
    ribbonDark: '#C9BEA8',
    accentDot: '#FFF8EB',
    hasPattern: 'stripes',
  },
  {
    id: 'gift_03',
    slotIndex: 2,
    label: 'Gift 03',
    wrapBase: '#1E5288',
    wrapLight: '#3A79B8',
    wrapDark: '#103154',
    ribbonBase: '#C9D6E3',
    ribbonLight: '#F4FAFF',
    ribbonDark: '#7B8EA3',
    accentDot: '#E8F3FF',
    hasPattern: 'dots',
  },
  {
    id: 'gift_04',
    slotIndex: 3,
    label: 'Gift 04',
    wrapBase: '#D4A847',
    wrapLight: '#F4D58D',
    wrapDark: '#966F21',
    ribbonBase: '#B52030',
    ribbonLight: '#DF3C4C',
    ribbonDark: '#73111C',
    accentDot: '#FFF1CA',
    hasPattern: 'foil',
  },
  {
    id: 'gift_05',
    slotIndex: 4,
    label: 'Gift 05',
    wrapBase: '#6D1D33',
    wrapLight: '#99304E',
    wrapDark: '#420E1D',
    ribbonBase: '#F4D58D',
    ribbonLight: '#FFF0C2',
    ribbonDark: '#AE8A3E',
    accentDot: '#F7DF9E',
    hasPattern: 'diamond',
  },
  {
    id: 'gift_06',
    slotIndex: 5,
    label: 'Gift 06',
    wrapBase: '#F2ECE1',
    wrapLight: '#FFFFFF',
    wrapDark: '#C9BFB0',
    ribbonBase: '#C62838',
    ribbonLight: '#E34B59',
    ribbonDark: '#871825',
    accentDot: '#C62838',
    hasPattern: 'stripes',
  },
  {
    id: 'gift_07',
    slotIndex: 6,
    label: 'Gift 07',
    wrapBase: '#1D754E',
    wrapLight: '#2FA16F',
    wrapDark: '#0F452E',
    ribbonBase: '#EBC86E',
    ribbonLight: '#FBF0C7',
    ribbonDark: '#A17E2B',
    accentDot: '#F4D58D',
    hasPattern: 'dots',
  },
  {
    id: 'gift_08',
    slotIndex: 7,
    label: 'Gift 08',
    wrapBase: '#78B6DF',
    wrapLight: '#B5DDF7',
    wrapDark: '#3F7FA8',
    ribbonBase: '#F4FAFF',
    ribbonLight: '#FFFFFF',
    ribbonDark: '#B3CEE0',
    accentDot: '#FFFFFF',
    hasPattern: 'dots',
  },
  {
    id: 'gift_09',
    slotIndex: 8,
    label: 'Gift 09',
    wrapBase: '#4B2868',
    wrapLight: '#704296',
    wrapDark: '#2C1540',
    ribbonBase: '#F0CC75',
    ribbonLight: '#FCF0C6',
    ribbonDark: '#A37D28',
    accentDot: '#F4D58D',
    hasPattern: 'foil',
  },
  {
    id: 'gift_10',
    slotIndex: 9,
    label: 'Gift 10',
    wrapBase: '#132D5E',
    wrapLight: '#244A8F',
    wrapDark: '#091836',
    ribbonBase: '#F4D58D',
    ribbonLight: '#FFF2CB',
    ribbonDark: '#A98230',
    accentDot: '#F4D58D',
    hasPattern: 'diamond',
  },
];

export const GIFT_WRAPPING_MAP: Record<GiftId, GiftWrappingVisual> = GIFT_WRAPPINGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GiftId, GiftWrappingVisual>
);
