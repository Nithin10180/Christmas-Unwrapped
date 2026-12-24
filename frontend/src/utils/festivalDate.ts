/**
 * Automatic festival date messaging based on the visitor's local date.
 * Includes a dev-only override (VITE_DATE_OVERRIDE or ?__devDate=YYYY-MM-DD in DEV mode only).
 * Never exposed in the production UI.
 */

export interface FestivalGreeting {
  headline: string;
  bodyParagraphs: string[];
  cakeLine: string;
  newYearLine: string;
  signatureLabel: string;
  signatureName: string;
  upcomingYear: number;
  occasionKey: 'pre-eve' | 'christmas-eve' | 'christmas' | 'seasons' | 'new-years-eve' | 'new-year';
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

export function getFestivalGreeting(visitorName: string, now: Date = getEffectiveLocalDate()): FestivalGreeting {
  const safeName = visitorName.trim() || 'Friend';
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate(); // 1-31
  const currentYear = now.getFullYear();

  // Upcoming year calculated dynamically (never hardcoded)
  const upcomingYear = month === 1 && day === 1 ? currentYear : month === 12 ? currentYear + 1 : currentYear + 1;

  if (month === 12 && day === 25) {
    return {
      headline: `Merry Christmas, ${safeName}! 🎄❤️`,
      bodyParagraphs: [
        'May your Christmas be filled with love, laughter, peace and beautiful memories.',
        'May Jesus bless you and your family with happiness, good health and success. ✨',
      ],
      cakeLine: "Here's a little piece of Christmas cake for you! 🍰",
      newYearLine: `A wonderful New Year is just around the corner. May ${upcomingYear} bring you countless reasons to smile! 🎆`,
      signatureLabel: 'With love,',
      signatureName: 'Nithin Thokkala ❤️',
      upcomingYear,
      occasionKey: 'christmas',
    };
  }

  if (month === 12 && day === 24) {
    return {
      headline: `Happy Christmas Eve, ${safeName}! 🎅`,
      bodyParagraphs: [
        'May tonight glow with warmth, gentle laughter, and the quiet magic of Christmas approaching.',
        'May Jesus bless you and your family with peace, good health, and joyful moments. ✨',
      ],
      cakeLine: "Here's a warm slice of Christmas cake while we wait for morning! 🍰",
      newYearLine: `A wonderful New Year is just around the corner. May ${upcomingYear} bring you countless reasons to smile! 🎆`,
      signatureLabel: 'With love,',
      signatureName: 'Nithin Thokkala ❤️',
      upcomingYear,
      occasionKey: 'christmas-eve',
    };
  }

  if (month === 12 && day >= 26 && day <= 30) {
    return {
      headline: `Season's Greetings, ${safeName}! ✨`,
      bodyParagraphs: [
        'May the lingering warmth of Christmas keep your days bright, peaceful, and full of love.',
        'May you and your family stay blessed with happiness, good health, and wonderful memories. 🎄',
      ],
      cakeLine: "Here's a festive piece of Christmas cake to keep the sweetness going! 🍰",
      newYearLine: `${upcomingYear} is just around the corner — may the coming year greet you with hope, joy, and bright new beginnings! 🎆`,
      signatureLabel: 'With love,',
      signatureName: 'Nithin Thokkala ❤️',
      upcomingYear,
      occasionKey: 'seasons',
    };
  }

  if (month === 12 && day === 31) {
    return {
      headline: `Happy New Year's Eve, ${safeName}! 🎆`,
      bodyParagraphs: [
        'Wishing you a sparkling final evening filled with gratitude, warmth, and laughter.',
        'May you step forward blessed with good health, kindness, and peace in every season. ✨',
      ],
      cakeLine: "Here's a sweet festive slice to celebrate tonight! 🍰",
      newYearLine: `May ${upcomingYear} bring you countless reasons to smile, dream boldly, and shine! 🎉`,
      signatureLabel: 'With love,',
      signatureName: 'Nithin Thokkala ❤️',
      upcomingYear,
      occasionKey: 'new-years-eve',
    };
  }

  if (month === 1 && day === 1) {
    return {
      headline: `Happy New Year, ${safeName}! 🎉`,
      bodyParagraphs: [
        `Wishing you a joyful start to ${currentYear}, wrapped in love, warmth, and bright moments.`,
        'May Jesus bless you and your family with happiness, good health, and success all year long. ✨',
      ],
      cakeLine: "Here's a celebratory slice to sweeten your first day of the year! 🍰",
      newYearLine: `May ${currentYear} bring you countless reasons to smile and memories worth keeping forever! 🎆`,
      signatureLabel: 'With love,',
      signatureName: 'Nithin Thokkala ❤️',
      upcomingYear: currentYear,
      occasionKey: 'new-year',
    };
  }

  // Before December 24 (and other dates outside Dec 24–Jan 1)
  return {
    headline: 'Christmas Magic Is Coming! 🎄',
    bodyParagraphs: [
      `Wishing you warm winter days ahead, ${safeName}, filled with love, laughter, and cozy wonder.`,
      'May Jesus bless you and your family with peace, good health, and joy in every season. ✨',
    ],
    cakeLine: "Here's an early little piece of Christmas cake just for you! 🍰",
    newYearLine: `May ${upcomingYear} also bring you countless bright moments and reasons to smile! 🎆`,
    signatureLabel: 'With love,',
    signatureName: 'Nithin Thokkala ❤️',
    upcomingYear,
    occasionKey: 'pre-eve',
  };
}
