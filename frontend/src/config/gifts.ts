/**
 * Phase 4 complete configuration for all 10 unique Christmas gifts:
 * Exact Phase 4 titles & subtitles, bespoke envelope themes, gift-matched butterfly palettes,
 * luxury 3D wrapping configs, and exclusive Gift 10 Golden Christmas Treasure letter.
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

export interface EnvelopeTheme {
  bodyGradient: string;
  flapGradient: string;
  borderColor: string;
  innerBorderColor: string;
  inkColor: string;
  subInkColor: string;
  sealGradient: string;
  sealRimColor: string;
  sealIconColor: string;
  sealShape: 'heart' | 'rose' | 'diamond' | 'snowflake' | 'cherry' | 'candle' | 'star' | 'cross' | 'coffee' | 'royal';
  glowColor: string;
  motif: 'heart' | 'petals' | 'gold-filigree' | 'snowflakes' | 'cherries' | 'candlelight' | 'constellations' | 'botanical' | 'linen-cream' | 'royal-ornaments';
}

export interface ButterflyPalette {
  upperOuter: string;
  upperInner: string;
  lowerOuter: string;
  lowerInner: string;
  vein: string;
  rimGlow: string;
  accent: string;
  shimmer: string;
  isRoyalGold?: boolean;
}

export interface GiftConfigEntry {
  id: GiftId;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  image: string | null;
  gif: string | null;
  audio: string | null;
  video: string | null;
  customComponent: string;
  isConfigured: boolean;
  envelope: EnvelopeTheme;
  butterfly: ButterflyPalette;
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
  {
    id: 'gift_01',
    number: '01',
    title: 'A Warm Christmas Hug',
    subtitle: 'Because everyone deserves a little extra warmth.',
    description: 'A comforting plush teddy bear offering a warm virtual hug.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-01.mp4', customComponent: 'TeddyBear', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #6E1D2C 0%, #4C111E 56%, #330A13 100%)',
      flapGradient: 'linear-gradient(180deg, #872638 0%, #521320 100%)',
      borderColor: 'rgba(232, 198, 168, 0.55)',
      innerBorderColor: 'rgba(244, 214, 192, 0.25)',
      inkColor: '#FBECE2',
      subInkColor: 'rgba(245, 224, 206, 0.82)',
      sealGradient: 'radial-gradient(circle at 35% 30%, #E08B92 0%, #A83244 55%, #661322 100%)',
      sealRimColor: 'rgba(245, 214, 196, 0.88)',
      sealIconColor: '#FBECE2',
      sealShape: 'heart',
      glowColor: 'rgba(244, 194, 178, 0.72)',
      motif: 'heart',
    },
    butterfly: {
      upperOuter: '#7E1E32', upperInner: '#D69A8A', lowerOuter: '#5A1424', lowerInner: '#F3DFCE',
      vein: '#F5E4D6', rimGlow: 'rgba(236, 178, 162, 0.85)', accent: '#F6E8DC', shimmer: '#FFF4EA',
    },
  },
  {
    id: 'gift_02',
    number: '02',
    title: 'A Bouquet of Happiness',
    subtitle: 'May beautiful things bloom in your life.',
    description: 'A luxury bouquet of layered deep-red roses wrapped in champagne satin.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-02.mp4', customComponent: 'RoseBouquet', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #9E263D 0%, #721728 55%, #4A0D18 100%)',
      flapGradient: 'linear-gradient(180deg, #B6324B 0%, #7D1B2D 100%)',
      borderColor: 'rgba(244, 210, 172, 0.6)',
      innerBorderColor: 'rgba(255, 228, 204, 0.28)',
      inkColor: '#FFF0E6',
      subInkColor: 'rgba(255, 226, 212, 0.85)',
      sealGradient: 'radial-gradient(circle at 32% 30%, #F0D2A2 0%, #C6985B 58%, #825E30 100%)',
      sealRimColor: 'rgba(255, 240, 210, 0.92)',
      sealIconColor: '#5B1222',
      sealShape: 'rose',
      glowColor: 'rgba(255, 205, 198, 0.72)',
      motif: 'petals',
    },
    butterfly: {
      upperOuter: '#B8253E', upperInner: '#F19BA8', lowerOuter: '#84172B', lowerInner: '#F4DFB4',
      vein: '#F9E6C4', rimGlow: 'rgba(255, 175, 188, 0.85)', accent: '#FFF2DC', shimmer: '#FFE5EC',
    },
  },
  {
    id: 'gift_03',
    number: '03',
    title: 'Luxury Chocolate Hamper',
    subtitle: 'A little sweetness, especially for you.',
    description: 'A velvet assortment of artisanal chocolates with uplifting notes.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-03.mp4', customComponent: 'ChocolateBox', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #4E2C1B 0%, #341A0F 58%, #1F0E08 100%)',
      flapGradient: 'linear-gradient(180deg, #623924 0%, #3A1E11 100%)',
      borderColor: 'rgba(218, 178, 108, 0.75)',
      innerBorderColor: 'rgba(228, 192, 126, 0.34)',
      inkColor: '#F5E4C3',
      subInkColor: 'rgba(236, 210, 168, 0.82)',
      sealGradient: 'radial-gradient(circle at 32% 28%, #F2D79A 0%, #BA8D45 60%, #73501E 100%)',
      sealRimColor: 'rgba(252, 232, 188, 0.92)',
      sealIconColor: '#3A1D0F',
      sealShape: 'diamond',
      glowColor: 'rgba(242, 196, 118, 0.7)',
      motif: 'gold-filigree',
    },
    butterfly: {
      upperOuter: '#61341B', upperInner: '#D69442', lowerOuter: '#3F2010', lowerInner: '#F1CF84',
      vein: '#F7DFAC', rimGlow: 'rgba(238, 188, 104, 0.88)', accent: '#FFF1CE', shimmer: '#FFE4A8',
    },
  },
  {
    id: 'gift_04',
    number: '04',
    title: 'Magical Christmas Snow Globe',
    subtitle: 'A beautiful memory captured in a little world.',
    description: 'A crystal snow globe engraved with your name.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-04.mp4', customComponent: 'SnowGlobe', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #DDECF8 0%, #B4D0EA 56%, #88AED4 100%)',
      flapGradient: 'linear-gradient(180deg, #EAF4FC 0%, #A9C8E4 100%)',
      borderColor: 'rgba(255, 255, 255, 0.82)',
      innerBorderColor: 'rgba(42, 74, 112, 0.28)',
      inkColor: '#122947',
      subInkColor: 'rgba(24, 52, 86, 0.82)',
      sealGradient: 'radial-gradient(circle at 34% 28%, #FFFFFF 0%, #C6D8EA 56%, #6F8EAA 100%)',
      sealRimColor: 'rgba(255, 255, 255, 0.95)',
      sealIconColor: '#254C75',
      sealShape: 'snowflake',
      glowColor: 'rgba(218, 240, 255, 0.85)',
      motif: 'snowflakes',
    },
    butterfly: {
      upperOuter: '#6FA3D2', upperInner: '#DCEFF9', lowerOuter: '#4A79A8', lowerInner: '#F4F9FD',
      vein: '#FFFFFF', rimGlow: 'rgba(202, 232, 255, 0.92)', accent: '#FFFFFF', shimmer: '#E0F2FF',
    },
  },
  {
    id: 'gift_05',
    number: '05',
    title: 'Christmas Celebration Cake',
    subtitle: 'Every little victory deserves a celebration.',
    description: 'A layered patisserie Christmas cake ready for a wish.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-05.mp4', customComponent: 'ChristmasCake', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #FAF4EB 0%, #EFE3D2 56%, #DFCBB1 100%)',
      flapGradient: 'linear-gradient(180deg, #FFFFFF 0%, #E7D6C0 100%)',
      borderColor: 'rgba(182, 134, 88, 0.58)',
      innerBorderColor: 'rgba(148, 34, 54, 0.24)',
      inkColor: '#781C2D',
      subInkColor: 'rgba(78, 52, 42, 0.85)',
      sealGradient: 'radial-gradient(circle at 35% 30%, #D9485E 0%, #9E1E34 58%, #5F0D1C 100%)',
      sealRimColor: 'rgba(252, 224, 210, 0.92)',
      sealIconColor: '#FFF3EB',
      sealShape: 'cherry',
      glowColor: 'rgba(255, 216, 206, 0.72)',
      motif: 'cherries',
    },
    butterfly: {
      upperOuter: '#C42840', upperInner: '#F6C2CC', lowerOuter: '#961C30', lowerInner: '#FAF3E8',
      vein: '#8C2535', rimGlow: 'rgba(255, 198, 208, 0.88)', accent: '#FFF8F0', shimmer: '#FFEBF0',
    },
  },
  {
    id: 'gift_06',
    number: '06',
    title: 'A Light of Hope',
    subtitle: 'Even the smallest light can brighten the darkest night.',
    description: 'An ivory glass candle that flickers softly in the winter night.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-06.mp4', customComponent: 'ChristmasCandle', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #EFE0BE 0%, #D5BC8A 56%, #AE915C 100%)',
      flapGradient: 'linear-gradient(180deg, #F6E9CB 0%, #C8AB74 100%)',
      borderColor: 'rgba(255, 246, 220, 0.72)',
      innerBorderColor: 'rgba(84, 62, 26, 0.25)',
      inkColor: '#3A2812',
      subInkColor: 'rgba(66, 46, 22, 0.85)',
      sealGradient: 'radial-gradient(circle at 32% 30%, #FFE6A6 0%, #D69838 58%, #8F5A12 100%)',
      sealRimColor: 'rgba(255, 248, 222, 0.94)',
      sealIconColor: '#4A2B0A',
      sealShape: 'candle',
      glowColor: 'rgba(255, 226, 152, 0.82)',
      motif: 'candlelight',
    },
    butterfly: {
      upperOuter: '#D98E2B', upperInner: '#F9E3AE', lowerOuter: '#A66618', lowerInner: '#FFF7E2',
      vein: '#FFF2CE', rimGlow: 'rgba(255, 222, 138, 0.92)', accent: '#FFFFFF', shimmer: '#FFF0C2',
    },
  },
  {
    id: 'gift_07',
    number: '07',
    title: 'The Golden Wishing Star',
    subtitle: 'A little magic for your biggest dreams.',
    description: 'A dimensional champagne-gold star to carry your private wish.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-07.mp4', customComponent: 'WishingStar', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #162B50 0%, #0D1A36 56%, #070E20 100%)',
      flapGradient: 'linear-gradient(180deg, #1E3866 0%, #0F2042 100%)',
      borderColor: 'rgba(222, 186, 118, 0.72)',
      innerBorderColor: 'rgba(232, 200, 138, 0.34)',
      inkColor: '#F6E4BE',
      subInkColor: 'rgba(218, 208, 244, 0.82)',
      sealGradient: 'radial-gradient(circle at 32% 28%, #F8DF9F 0%, #C69844 58%, #73531C 100%)',
      sealRimColor: 'rgba(255, 238, 194, 0.95)',
      sealIconColor: '#102042',
      sealShape: 'star',
      glowColor: 'rgba(228, 198, 255, 0.72)',
      motif: 'constellations',
    },
    butterfly: {
      upperOuter: '#203E78', upperInner: '#8E68C6', lowerOuter: '#142852', lowerInner: '#EAC672',
      vein: '#F8E4AE', rimGlow: 'rgba(212, 184, 255, 0.88)', accent: '#FFF2CE', shimmer: '#D8CCFF',
    },
  },
  {
    id: 'gift_08',
    number: '08',
    title: 'A Christmas Blessing',
    subtitle: 'May peace, faith and happiness surround you.',
    description: 'A serene golden cross beneath heavenly light rays and a star.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-08.mp4', customComponent: 'ChristmasBlessing', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #FFFFFF 0%, #F4EFE6 56%, #E5DCCB 100%)',
      flapGradient: 'linear-gradient(180deg, #FFFFFF 0%, #EBE3D4 100%)',
      borderColor: 'rgba(212, 175, 117, 0.85)',
      innerBorderColor: 'rgba(182, 146, 86, 0.36)',
      inkColor: '#4A3618',
      subInkColor: 'rgba(92, 74, 48, 0.86)',
      sealGradient: 'radial-gradient(circle at 32% 28%, #F9E5B2 0%, #CFA256 58%, #856224 100%)',
      sealRimColor: 'rgba(255, 246, 224, 0.96)',
      sealIconColor: '#4A3310',
      sealShape: 'cross',
      glowColor: 'rgba(255, 240, 198, 0.88)',
      motif: 'botanical',
    },
    butterfly: {
      upperOuter: '#ECE8DF', upperInner: '#F9E8BE', lowerOuter: '#FFFFFF', lowerInner: '#DFC080',
      vein: '#C9A052', rimGlow: 'rgba(255, 242, 200, 0.95)', accent: '#FFFFFF', shimmer: '#FFF7DF',
    },
  },
  {
    id: 'gift_09',
    number: '09',
    title: 'A Cup of Comfort',
    subtitle: 'A little warmth for your heart and soul.',
    description: 'A ceramic mug of steaming hot chocolate bearing your name.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-09.mp4', customComponent: 'HotChocolate', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(155deg, #644230 0%, #482D1F 56%, #2F1C12 100%)',
      flapGradient: 'linear-gradient(180deg, #77503A 0%, #4D3020 100%)',
      borderColor: 'rgba(242, 224, 198, 0.58)',
      innerBorderColor: 'rgba(242, 224, 198, 0.25)',
      inkColor: '#FAF0E2',
      subInkColor: 'rgba(240, 220, 192, 0.84)',
      sealGradient: 'radial-gradient(circle at 34% 28%, #FAF0E2 0%, #D4B490 56%, #8C6846 100%)',
      sealRimColor: 'rgba(252, 242, 226, 0.9)',
      sealIconColor: '#42281A',
      sealShape: 'coffee',
      glowColor: 'rgba(240, 204, 162, 0.72)',
      motif: 'linen-cream',
    },
    butterfly: {
      upperOuter: '#6D432A', upperInner: '#D69E66', lowerOuter: '#4A2C1B', lowerInner: '#F6E8D4',
      vein: '#F5E4CC', rimGlow: 'rgba(242, 206, 162, 0.86)', accent: '#FFF4E4', shimmer: '#F2D4B0',
    },
  },
  {
    id: 'gift_10',
    number: '10',
    title: 'The Golden Christmas Treasure',
    subtitle: 'Something extraordinary for someone special.',
    description: 'A royal mahogany-and-gold treasure chest holding a crystal star, golden ticket, and exclusive golden envelope.',
    image: null, gif: null, audio: null, video: '/videos/gifts/gift-10.mp4', customComponent: 'GoldenTreasureChest', isConfigured: true,
    envelope: {
      bodyGradient: 'linear-gradient(150deg, #F6E4B4 0%, #D5AB5E 50%, #9E742E 100%)',
      flapGradient: 'linear-gradient(180deg, #FBEBC2 0%, #C89948 100%)',
      borderColor: 'rgba(255, 246, 212, 0.92)',
      innerBorderColor: 'rgba(78, 52, 16, 0.34)',
      inkColor: '#4A1220',
      subInkColor: 'rgba(59, 40, 20, 0.9)',
      sealGradient: 'radial-gradient(circle at 32% 28%, #FFF2C8 0%, #D8A440 48%, #7E5410 100%)',
      sealRimColor: 'rgba(255, 248, 220, 0.98)',
      sealIconColor: '#4A1220',
      sealShape: 'royal',
      glowColor: 'rgba(255, 232, 152, 0.92)',
      motif: 'royal-ornaments',
    },
    butterfly: {
      upperOuter: '#C89228', upperInner: '#FCE8A4', lowerOuter: '#8F6214', lowerInner: '#FFF4D0',
      vein: '#FFF7DF', rimGlow: 'rgba(255, 232, 148, 0.96)', accent: '#FFFFFF', shimmer: '#FFE599',
      isRoyalGold: true,
    },
  },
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
          'Among all the Christmas surprises waiting to be discovered, this golden treasure found its way to you.',
          'And perhaps that is a little reminder that beautiful things can arrive when we least expect them.',
          "I hope you never underestimate your worth, your strength or the difference your presence makes in someone's life.",
          'May the coming year bring you opportunities you have been waiting for, happiness you never expected and memories you will cherish forever.',
          'May every difficult chapter teach you something beautiful, and may every new beginning bring you closer to your dreams.',
          'Just like these golden butterflies, may you find the courage to grow, the freedom to explore and the confidence to become everything you have always wanted to be.',
          'May Jesus bless you and your loved ones with good health, peace, happiness and success.',
          'You deserve a little extra magic this Christmas.',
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
