import { SITE_CONFIG } from '../config/site';

/**
 * Automatic festival date messaging based on the visitor's local date.
 * Always sources the default public sender name from SITE_CONFIG.defaultSenderName.
 * Includes a dev-only override (VITE_DATE_OVERRIDE or ?__devDate=YYYY-MM-DD in DEV mode only).
 */

export interface FestivalGreeting {
  eyebrow: string;
  headline: string;
  bodyParagraphs: string[];
  personalMessage: string | null;
  signatureLabel: string;
  signatureName: string;
  signatureEmoji: string;
  upcomingYear: number;
  occasionKey: 'pre-eve' | 'christmas-eve' | 'christmas' | 'seasons' | 'new-years-eve' | 'new-year';
}

export interface FestivalGreetingOptions {
  senderName?: string | null;
  personalMessage?: string | null;
  now?: Date;
}

export function getEffectiveLocalDate(): Date {
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(window.location.search);
    const devParam = params.get('__devDate') || import.meta.env.VITE_DATE_OVERRIDE;
    if (typeof devParam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(devParam)) {
      const [y, m, d] = devParam.split('-').map(Number);
      return new Date(y, m - 1, d, 12, 0, 0);
    }
  }
  return new Date();
}

export function getFestivalGreeting(
  visitorName: string,
  options: FestivalGreetingOptions = {}
): FestivalGreeting {
  const safeName = visitorName.trim() || 'Friend';
  const senderName = options.senderName?.trim() || SITE_CONFIG.defaultSenderName;
  const personalMessage = options.personalMessage?.trim() || null;
  const now = options.now ?? getEffectiveLocalDate();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const currentYear = now.getFullYear();

  const upcomingYear = month === 1 && day === 1 ? currentYear : currentYear + 1;
  const signatureLabel = SITE_CONFIG.signatureLabel;
  const signatureEmoji = SITE_CONFIG.signatureEmoji;

  if (month === 12 && day === 25) {
    return {
      eyebrow: 'December 25',
      headline: `Merry Christmas, ${safeName}! 🎄`,
      bodyParagraphs: [
        'May this Christmas bring you the kind of happiness that stays long after the celebrations are over.',
        'May Jesus bless you and your loved ones with peace, good health, success and beautiful memories.',
        'As another year comes to an end, I hope the coming year brings you closer to everything you have been working and praying for.',
        'May your difficult days become easier, your dreams come closer and your heart find countless reasons to smile.',
        "Here's a little Christmas sweetness for you. 🍰",
        `Wishing you a beautiful Christmas and a wonderful New Year ${upcomingYear} ahead.`,
      ],
      personalMessage,
      signatureLabel,
      signatureName: senderName,
      signatureEmoji,
      upcomingYear,
      occasionKey: 'christmas',
    };
  }

  if (month === 12 && day === 24) {
    return {
      eyebrow: 'Christmas Eve',
      headline: `Happy Christmas Eve, ${safeName}!`,
      bodyParagraphs: [
        'Tonight carries a quiet kind of magic — the warmth of familiar lights, shared gratitude, and the calm anticipation of Christmas morning.',
        'May Jesus bless you and your loved ones with peace, good health, success and beautiful memories.',
        `As another year draws gently to a close, I hope ${upcomingYear} brings you closer to everything you have been working and praying for.`,
        "Here's a little Christmas sweetness for you. 🍰",
      ],
      personalMessage,
      signatureLabel,
      signatureName: senderName,
      signatureEmoji,
      upcomingYear,
      occasionKey: 'christmas-eve',
    };
  }

  if (month === 12 && day >= 26 && day <= 30) {
    return {
      eyebrow: "Season's Greetings",
      headline: `Season's Greetings, ${safeName}!`,
      bodyParagraphs: [
        'May the quiet warmth of Christmas linger with you well into the days ahead, long after the lights grow still.',
        'May Jesus bless you and your loved ones with peace, good health, success and meaningful moments together.',
        `With ${upcomingYear} just around the corner, may the coming year bring you closer to everything you have been working and praying for.`,
        "Here's a little Christmas sweetness for you. 🍰",
      ],
      personalMessage,
      signatureLabel,
      signatureName: senderName,
      signatureEmoji,
      upcomingYear,
      occasionKey: 'seasons',
    };
  }

  if (month === 12 && day === 31) {
    return {
      eyebrow: "New Year's Eve",
      headline: `Happy New Year's Eve, ${safeName}!`,
      bodyParagraphs: [
        'As this year turns its final page, may you look back with pride and step forward with calm confidence and gratitude.',
        `May ${upcomingYear} bring you peace, good health, purposeful days and the kind of happiness that truly lasts.`,
        'May your difficult days become easier, your dreams come closer and your heart find countless reasons to smile.',
      ],
      personalMessage,
      signatureLabel,
      signatureName: senderName,
      signatureEmoji,
      upcomingYear,
      occasionKey: 'new-years-eve',
    };
  }

  if (month === 1 && day === 1) {
    return {
      eyebrow: `January 1 · ${currentYear}`,
      headline: `Happy New Year, ${safeName}!`,
      bodyParagraphs: [
        `May ${currentYear} unfold gently — bringing you clarity, quiet strength, good health and genuine reasons to celebrate.`,
        'May Jesus bless you and your loved ones with peace, purpose and success in every chapter of this new year.',
        'Here is to new beginnings, unforgettable memories and a little more magic in everyday life.',
      ],
      personalMessage,
      signatureLabel,
      signatureName: senderName,
      signatureEmoji,
      upcomingYear: currentYear,
      occasionKey: 'new-year',
    };
  }

  return {
    eyebrow: 'A Seasonal Note',
    headline: 'Christmas Magic Is Coming',
    bodyParagraphs: [
      `Wishing you a serene, joyful season ahead, ${safeName} — filled with warmth, gratitude and moments worth keeping.`,
      'May Jesus bless you and your loved ones with peace, good health, success and quiet happiness.',
      `As ${upcomingYear} approaches, may it bring you closer to everything you have been working and praying for.`,
      "Here's a little Christmas sweetness for you. 🍰",
    ],
    personalMessage,
    signatureLabel,
    signatureName: senderName,
    signatureEmoji,
    upcomingYear,
    occasionKey: 'pre-eve',
  };
}
