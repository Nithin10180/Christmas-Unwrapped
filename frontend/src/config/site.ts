/**
 * Single shared public branding & signature configuration.
 * Never place a full surname, secret trigger, or private credential in public frontend files.
 */
export const SITE_CONFIG = {
  appName: 'Christmas Unwrapped',
  tagline: 'Some gifts are meant to be discovered.',
  defaultSenderName: 'Nithin',
  signatureLabel: 'With love,',
  signatureEmoji: '❤️',
  totalGifts: 10,
  eventId: 'christmas_2026',
  introVideoUrl: '/videos/intro/101.mp4',
} as const;
