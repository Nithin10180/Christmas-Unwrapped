/**
 * Phase 3 complete configuration for all 10 unique Christmas gifts.
 * Preserves gift_01..gift_10 IDs, luxury 3D wrapping configs, and balanced CSPRNG rules.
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
  title: string;
  description: string;
  image: string | null;
  gif: string | null;
  audio: string | null;
  video: string | null;
  customComponent: string;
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
  dims: [number, number, number];
}

export const GIFTS_CONFIG: readonly GiftConfigEntry[] = [
  { id: 'gift_01', number: '01', title: 'A Warm Christmas Hug', description: 'A comforting plush teddy bear offering a warm virtual hug.', image: null, gif: null, audio: null, video: null, customComponent: 'TeddyBear', isConfigured: true },
  { id: 'gift_02', number: '02', title: 'A Bouquet of Happiness', description: 'A luxury bouquet of layered deep-red roses wrapped in champagne satin.', image: null, gif: null, audio: null, video: null, customComponent: 'RoseBouquet', isConfigured: true },
  { id: 'gift_03', number: '03', title: 'Sweet Little Moments', description: 'A velvet assortment of artisanal chocolates with uplifting notes.', image: null, gif: null, audio: null, video: null, customComponent: 'ChocolateBox', isConfigured: true },
  { id: 'gift_04', number: '04', title: 'A Little World of Christmas', description: 'A crystal snow globe engraved with your name.', image: null, gif: null, audio: null, video: null, customComponent: 'SnowGlobe', isConfigured: true },
  { id: 'gift_05', number: '05', title: 'A Slice of Christmas', description: 'A layered patisserie Christmas cake ready for a wish.', image: null, gif: null, audio: null, video: null, customComponent: 'ChristmasCake', isConfigured: true },
  { id: 'gift_06', number: '06', title: 'A Light of Hope', description: 'An ivory glass candle that flickers softly in the winter night.', image: null, gif: null, audio: null, video: null, customComponent: 'ChristmasCandle', isConfigured: true },
  { id: 'gift_07', number: '07', title: 'The Golden Wishing Star', description: 'A dimensional champagne-gold star to carry your private wish.', image: null, gif: null, audio: null, video: null, customComponent: 'WishingStar', isConfigured: true },
  { id: 'gift_08', number: '08', title: 'A Christmas Blessing', description: 'A serene golden cross beneath heavenly light rays and a star.', image: null, gif: null, audio: null, video: null, customComponent: 'ChristmasBlessing', isConfigured: true },
  { id: 'gift_09', number: '09', title: 'A Cup of Comfort', description: 'A ceramic mug of steaming hot chocolate bearing your name.', image: null, gif: null, audio: null, video: null, customComponent: 'HotChocolate', isConfigured: true },
  { id: 'gift_10', number: '10', title: 'The Golden Letter', description: 'A wax-sealed champagne-gold envelope releasing butterflies and a handwritten letter.', image: null, gif: null, audio: null, video: null, customComponent: 'GoldenEnvelope', isConfigured: true },
];

export const GIFT_CONFIG_MAP: Record<GiftId, GiftConfigEntry> = GIFTS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GiftId, GiftConfigEntry>
);

export const GIFT_TITLE_BY_ID: Record<GiftId, string> = GIFTS_CONFIG.reduce(
  (acc, item) => {
    acc[item.id] = item.title;
    return acc;
  },
  {} as Record<GiftId, string>
);

export function getGiftGreetingMessage(
  giftId: GiftId,
  recipientName: string,
  nextYear: number
): { headline: string; paragraphs: string[] } {
  const safeName = recipientName.trim() || 'Friend';

  switch (giftId) {
    case 'gift_01':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'Some days, all we need is a little warmth, a little kindness and someone who reminds us that we matter.',
          'Consider this a warm Christmas hug from me.',
          'May you always find comfort during difficult days, happiness in unexpected moments and people who genuinely care about you.',
          'You deserve all the good things coming your way.',
        ],
      };
    case 'gift_02':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'These roses are a little reminder that beautiful things take time to grow.',
          'May your life bloom with happiness, meaningful friendships, wonderful opportunities and countless reasons to smile.',
          'May you always feel appreciated for the person you are.',
          'Keep growing, keep believing and keep smiling.',
        ],
      };
    case 'gift_03':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'Life is made sweeter by the little moments we often forget to appreciate.',
          'May your Christmas be filled with laughter, delicious food, unforgettable memories and the company of people who make you happy.',
          'I hope the coming year brings you more sweet moments than you can count.',
        ],
      };
    case 'gift_04':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'If I could save a beautiful Christmas memory inside this little snow globe, I would save a moment filled with laughter, peace and happiness.',
          'May your life be filled with memories worth keeping and people worth remembering.',
          'Whenever life feels overwhelming, remember that even the wildest snow eventually settles.',
        ],
      };
    case 'gift_05':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          "Here's a little slice of happiness especially for you.",
          'May you celebrate every achievement, appreciate every little victory and find joy in the moments that make life beautiful.',
          'Make a wish today.',
          'I hope the coming year gives you more reasons to celebrate than you ever imagined.',
        ],
      };
    case 'gift_06':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'Even the smallest light can make a difference on the darkest night.',
          'May this candle remind you that difficult moments are temporary and brighter days are always possible.',
          'May you find the strength to keep going, the courage to begin again and the peace you have been looking for.',
          'Never lose hope.',
        ],
      };
    case 'gift_07':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          `May the dreams you quietly carry in your heart become beautiful realities in ${nextYear}.`,
          'May you discover opportunities you never expected, achieve things you once thought impossible and find happiness along the way.',
          'Keep believing in yourself.',
          'Your story still has so many beautiful chapters waiting to be written.',
        ],
      };
    case 'gift_08':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          'May Jesus bless you and your loved ones with good health, happiness, peace and strength.',
          'May your prayers bring you comfort, your faith give you courage and your heart remain filled with kindness.',
          'May you find guidance in uncertain moments and hope whenever life becomes difficult.',
          'Wishing you a blessed Christmas and a beautiful year ahead.',
        ],
      };
    case 'gift_09':
      return {
        headline: `Merry Christmas, ${safeName}!`,
        paragraphs: [
          "Here's a warm cup of comfort for the moments when life feels a little too busy.",
          'Take a breath, slow down and appreciate how far you have already come.',
          'You do not need to have everything figured out today.',
          'May the coming year bring you peaceful mornings, beautiful evenings and a heart filled with contentment.',
        ],
      };
    case 'gift_10':
    default:
      return {
        headline: `Dear ${safeName},`,
        paragraphs: [
          'Sometimes, the most meaningful gifts are the words we do not say often enough.',
          'This Christmas, I wanted to remind you that your presence matters, your dreams are worth pursuing and your happiness is something worth protecting.',
          'Whatever this year has brought you, the beautiful moments, the difficult days and everything in between, I hope you are proud of how far you have come.',
          'May the coming year bring you unexpected happiness, genuine friendships, exciting opportunities and the courage to follow your heart.',
          'Just like these butterflies, may you find the freedom to grow, the strength to change and the confidence to become everything you wish to be.',
          'May Jesus bless you and your family with good health, peace and countless beautiful memories.',
          'Merry Christmas and a wonderful New Year.',
        ],
      };
  }
}

export const GIFT_WRAPPINGS: readonly GiftWrappingVisual[] = [
  { id: 'gift_01', number: '01', slotIndex: 0, label: 'Gift 01', wrapBase: '#6D1828', wrapLight: '#8E2538', wrapDark: '#3E0B15', ribbonBase: '#D4AF75', ribbonLight: '#EFE0BD', ribbonDark: '#8E6F3A', metalness: 0.08, roughness: 0.86, ribbonMetalness: 0.62, ribbonRoughness: 0.28, texture: 'velvet', shape: 'cube', dims: [0.84, 0.68, 0.84] },
  { id: 'gift_02', number: '02', slotIndex: 1, label: 'Gift 02', wrapBase: '#12372A', wrapLight: '#1E5240', wrapDark: '#081D16', ribbonBase: '#E2CCA2', ribbonLight: '#F7EFE0', ribbonDark: '#A0885B', metalness: 0.05, roughness: 0.78, ribbonMetalness: 0.42, ribbonRoughness: 0.34, texture: 'matte', shape: 'tall', dims: [0.68, 0.92, 0.68] },
  { id: 'gift_03', number: '03', slotIndex: 2, label: 'Gift 03', wrapBase: '#10213A', wrapLight: '#1D375E', wrapDark: '#071120', ribbonBase: '#CBD4DF', ribbonLight: '#F2F6FA', ribbonDark: '#7C8B9B', metalness: 0.14, roughness: 0.62, ribbonMetalness: 0.78, ribbonRoughness: 0.22, texture: 'matte', shape: 'wide', dims: [1.02, 0.48, 0.72] },
  { id: 'gift_04', number: '04', slotIndex: 3, label: 'Gift 04', wrapBase: '#EFE7DA', wrapLight: '#FAF6F0', wrapDark: '#C9BEA9', ribbonBase: '#781C2D', ribbonLight: '#9F2B41', ribbonDark: '#470D19', metalness: 0.04, roughness: 0.88, ribbonMetalness: 0.28, ribbonRoughness: 0.38, texture: 'linen', shape: 'hatbox', dims: [0.84, 0.64, 0.84] },
  { id: 'gift_05', number: '05', slotIndex: 4, label: 'Gift 05', wrapBase: '#C8A366', wrapLight: '#E8D3AA', wrapDark: '#866632', ribbonBase: '#F5EFE5', ribbonLight: '#FFFFFF', ribbonDark: '#CFC3AE', metalness: 0.74, roughness: 0.28, ribbonMetalness: 0.18, ribbonRoughness: 0.42, texture: 'foil', shape: 'boutique', dims: [0.92, 0.56, 0.78] },
  { id: 'gift_06', number: '06', slotIndex: 5, label: 'Gift 06', wrapBase: '#0E4030', wrapLight: '#18634B', wrapDark: '#06241B', ribbonBase: '#D9B67A', ribbonLight: '#F3E3BE', ribbonDark: '#8D6E39', metalness: 0.18, roughness: 0.56, ribbonMetalness: 0.84, ribbonRoughness: 0.2, texture: 'velvet', shape: 'cube', dims: [0.78, 0.74, 0.78] },
  { id: 'gift_07', number: '07', slotIndex: 6, label: 'Gift 07', wrapBase: '#591522', wrapLight: '#7D2234', wrapDark: '#300912', ribbonBase: '#F2EADE', ribbonLight: '#FFFFFF', ribbonDark: '#C4B7A2', metalness: 0.08, roughness: 0.84, ribbonMetalness: 0.22, ribbonRoughness: 0.36, texture: 'velvet', shape: 'monolith', dims: [0.64, 0.98, 0.64] },
  { id: 'gift_08', number: '08', slotIndex: 7, label: 'Gift 08', wrapBase: '#E9EEF2', wrapLight: '#FFFFFF', wrapDark: '#BFC9D4', ribbonBase: '#BAC5D1', ribbonLight: '#EDF2F7', ribbonDark: '#788594', metalness: 0.28, roughness: 0.34, ribbonMetalness: 0.8, ribbonRoughness: 0.2, texture: 'pearl', shape: 'hatbox', dims: [0.78, 0.58, 0.78] },
  { id: 'gift_09', number: '09', slotIndex: 8, label: 'Gift 09', wrapBase: '#20242C', wrapLight: '#363C49', wrapDark: '#101318', ribbonBase: '#D4AF75', ribbonLight: '#EFE0BD', ribbonDark: '#876A37', metalness: 0.12, roughness: 0.82, ribbonMetalness: 0.78, ribbonRoughness: 0.24, texture: 'velvet', shape: 'wide', dims: [0.98, 0.52, 0.74] },
  { id: 'gift_10', number: '10', slotIndex: 9, label: 'Gift 10', wrapBase: '#163266', wrapLight: '#244A8E', wrapDark: '#0B1B3B', ribbonBase: '#E8D3AA', ribbonLight: '#FAF1DF', ribbonDark: '#A08657', metalness: 0.16, roughness: 0.66, ribbonMetalness: 0.68, ribbonRoughness: 0.26, texture: 'linen', shape: 'tall', dims: [0.72, 0.84, 0.72] },
];

export const GIFT_WRAPPING_MAP: Record<GiftId, GiftWrappingVisual> = GIFT_WRAPPINGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GiftId, GiftWrappingVisual>
);
