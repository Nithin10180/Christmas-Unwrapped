import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Loader2, Mail, X } from 'lucide-react';
import { GIFT_CONFIG_MAP, getGiftGreetingMessage, type GiftId } from '../../config/gifts';
import { recordGreetingDownload } from '../../services/api';
import { prefersReducedMotion } from '../../utils/device';
import { generateGoldenTicketPng } from '../../utils/goldenTicketPng';
import { generateGiftCardPng } from '../../utils/greetingCardPng';
import { ButterflyExperience } from './ButterflyExperience';
import { GiftMemeModal } from './GiftMemeModal';
import { GiftTitleReveal } from './GiftTitleReveal';
import { PersonalisedChristmasLetter } from './PersonalisedChristmasLetter';
import { UniversalChristmasEnvelope } from './UniversalChristmasEnvelope';

const LazyTeddyBear = lazy(() => import('./TeddyBear').then((m) => ({ default: m.TeddyBear })));
const LazyRoseBouquet = lazy(() => import('./RoseBouquet').then((m) => ({ default: m.RoseBouquet })));
const LazyChocolateBox = lazy(() => import('./ChocolateBox').then((m) => ({ default: m.ChocolateBox })));
const LazySnowGlobe = lazy(() => import('./SnowGlobe').then((m) => ({ default: m.SnowGlobe })));
const LazyChristmasCake = lazy(() => import('./ChristmasCake').then((m) => ({ default: m.ChristmasCake })));
const LazyChristmasCandle = lazy(() => import('./ChristmasCandle').then((m) => ({ default: m.ChristmasCandle })));
const LazyWishingStar = lazy(() => import('./WishingStar').then((m) => ({ default: m.WishingStar })));
const LazyChristmasBlessing = lazy(() => import('./ChristmasBlessing').then((m) => ({ default: m.ChristmasBlessing })));
const LazyHotChocolate = lazy(() => import('./HotChocolate').then((m) => ({ default: m.HotChocolate })));
const LazyGoldenTreasureChest = lazy(() =>
  import('./GoldenTreasureChest').then((m) => ({ default: m.GoldenTreasureChest }))
);

interface GiftExperienceProps {
  giftId: GiftId;
  recipientName: string;
  senderName: string;
  personalMessage?: string | null;
  isPreview?: boolean;
  initialOpenMeme?: boolean;
  onMemeAudioStart?: (whenPaused: () => void) => void;
  onMemeAudioEnd?: () => void;
  onReplayDelivery?: () => void;
  onSendToFriend?: () => void;
  onEnterAgain?: () => void;
  onClosePreview?: () => void;
}

type Stage = 'physical' | 'envelope' | 'butterflies' | 'letter';

/**
 * Coordinated Phase 4 Gift Experience State Machine for ALL 10 gifts:
 * 1) physical -> displays GiftTitleReveal + lazy-loaded unique gift artwork (01..09) or GoldenTreasureChest (10)
 * 2) envelope -> displays unique bespoke UniversalChristmasEnvelope matching the gift
 * 3) butterflies -> full-viewport LARGE articulated ButterflyExperience originating from envelope mouth
 * 4) letter -> unfolds PersonalisedChristmasLetter with ~1s handwritten signature after butterflies exit!
 */
export function GiftExperience({
  giftId,
  recipientName,
  senderName,
  personalMessage,
  isPreview = false,
  initialOpenMeme = false,
  onMemeAudioStart,
  onMemeAudioEnd,
  onReplayDelivery,
  onSendToFriend,
  onEnterAgain,
  onClosePreview,
}: GiftExperienceProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<Stage>(initialOpenMeme ? 'letter' : 'physical');
  const [replayNonce, setReplayNonce] = useState(0);
  const [envelopeOpening, setEnvelopeOpening] = useState(false);
  const [butterflySkipNonce, setButterflySkipNonce] = useState(0);
  const [butterflyOrigin, setButterflyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [memeOpen, setMemeOpen] = useState(initialOpenMeme);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const config = GIFT_CONFIG_MAP[giftId];
  const isGoldenTreasure = giftId === 'gift_10';
  const nextYear = useMemo(() => {
    const now = new Date();
    return now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1;
  }, []);
  const greeting = useMemo(
    () => getGiftGreetingMessage(giftId, recipientName, nextYear),
    [giftId, recipientName, nextYear]
  );

  useEffect(() => {
    setStage(initialOpenMeme ? 'letter' : 'physical');
    setEnvelopeOpening(false);
    setButterflyOrigin(null);
    setMemeOpen(initialOpenMeme);
  }, [giftId, initialOpenMeme, replayNonce]);

  useEffect(() => {
    if (!wrapRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrapRef.current,
        { opacity: 0, y: 18, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.72, ease: 'power3.out' }
      );
    }, wrapRef);
    return () => ctx.revert();
  }, [giftId]);

  const handleSaveCard = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const blob = await generateGiftCardPng({
        giftId,
        giftNumber: config.number,
        giftTitle: config.title,
        headline: greeting.headline,
        paragraphs: greeting.paragraphs,
        senderName,
        personalMessage: personalMessage ?? null,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Christmas-Gift-${config.number}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (!isPreview) void recordGreetingDownload().catch(() => {});
      setFeedback(`Saved Christmas-Gift-${config.number}.png`);
      window.setTimeout(() => setFeedback(null), 2800);
    } catch {
      setFeedback('Unable to save image right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTicket = async () => {
    try {
      const blob = await generateGoldenTicketPng({ recipientName, senderName });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'The-Golden-Christmas-Ticket.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setFeedback('Saved The-Golden-Christmas-Ticket.png');
      window.setTimeout(() => setFeedback(null), 2800);
    } catch {
      setFeedback('Unable to download ticket right now.');
    }
  };

  const handleShare = async () => {
    const cleanUrl = window.location.origin;
    const text = `I received "${config.title}" on Christmas Unwrapped!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Christmas Unwrapped', text, url: cleanUrl });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} ${cleanUrl}`);
        setFeedback('Link copied');
        window.setTimeout(() => setFeedback(null), 2600);
        return;
      }
      await handleSaveCard();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setFeedback('Tap Download Greeting to share anywhere.');
      window.setTimeout(() => setFeedback(null), 2800);
    }
  };

  const handleStartButterflyFlight = useCallback((origin: { x: number; y: number }) => {
    setButterflyOrigin(origin);
    setStage('butterflies');
  }, []);

  const handleButterfliesComplete = useCallback(() => {
    setStage('letter');
  }, []);

  const handleSkipButterflies = useCallback(() => {
    setButterflySkipNonce((n) => n + 1);
    setStage('letter');
  }, []);

  const handleReplayButterflies = useCallback(() => {
    const origin = butterflyOrigin ?? {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.45,
    };
    setButterflyOrigin(origin);
    setButterflySkipNonce((n) => n + 1);
    setStage('butterflies');
  }, [butterflyOrigin]);

  const handleReplayGift = useCallback(() => {
    setReplayNonce((n) => n + 1);
  }, []);

  const visualProps = { recipientName, senderName, replayNonce };

  const renderPhysicalGift = () => {
    switch (giftId) {
      case 'gift_01': return <LazyTeddyBear {...visualProps} />;
      case 'gift_02': return <LazyRoseBouquet {...visualProps} />;
      case 'gift_03': return <LazyChocolateBox {...visualProps} />;
      case 'gift_04': return <LazySnowGlobe {...visualProps} />;
      case 'gift_05': return <LazyChristmasCake {...visualProps} />;
      case 'gift_06': return <LazyChristmasCandle {...visualProps} />;
      case 'gift_07': return <LazyWishingStar {...visualProps} />;
      case 'gift_08': return <LazyChristmasBlessing {...visualProps} />;
      case 'gift_09': return <LazyHotChocolate {...visualProps} />;
      case 'gift_10':
      default:
        return (
          <LazyGoldenTreasureChest
            recipientName={recipientName}
            senderName={senderName}
            replayNonce={replayNonce}
            onContinueToEnvelope={() => setStage('envelope')}
          />
        );
    }
  };

  return (
    <>
      <div
        data-snow-ignore="true"
        className={`fixed inset-0 z-50 flex justify-center overflow-y-auto px-3.5 backdrop-blur-[6px] safe-pt safe-pb sm:px-6 ${
          stage === 'letter' && isGoldenTreasure ? 'items-start py-10 sm:py-12' : 'items-center py-6'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(8,18,34,0.8) 0%, rgba(5,10,18,0.92) 100%)',
        }}
      >
        <div
          ref={wrapRef}
          className="relative flex w-full max-w-[600px] flex-col items-center pb-8"
        >
          {isPreview && onClosePreview && (
            <div className="mb-2 flex items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#0B1628]/90 px-3.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#E8D3AA]">
              <span>Dev Preview · Gift {config.number}</span>
              <button
                type="button"
                onClick={onClosePreview}
                aria-label="Close gift preview"
                className="rounded-full p-0.5 text-[#E8D3AA] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Stage 1: Gift Title Reveal + Individual Physical Gift Experience */}
          {stage === 'physical' && (
            <div className="flex w-full flex-col items-center">
              <GiftTitleReveal
                giftNumber={config.number}
                giftTitle={config.title}
                subtitle={config.subtitle}
                recipientName={recipientName}
                isGoldenTreasure={isGoldenTreasure}
              />

              <Suspense
                fallback={
                  <div className="flex h-[220px] items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-[#D4AF75]" />
                  </div>
                }
              >
                {renderPhysicalGift()}
              </Suspense>

              {!isGoldenTreasure && (
                <button
                  type="button"
                  onClick={() => setStage('envelope')}
                  className="btn-burgundy-luxe mt-4 inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 text-sm font-medium tracking-wide text-[#F5EFE5]"
                >
                  <Mail className="h-4 w-4 text-[#E8D3AA]" />
                  <span>Open Your Christmas Letter →</span>
                </button>
              )}
            </div>
          )}

          {/* Stage 2 & 3: Bespoke Universal Envelope (fades title immediately on open so flap NEVER overlaps text!) */}
          {(stage === 'envelope' || stage === 'butterflies') && (
            <div className="flex w-full flex-col items-center">
              <div
                className={`transition-opacity duration-300 ${
                  envelopeOpening || stage === 'butterflies' ? 'pointer-events-none opacity-0' : 'opacity-100'
                }`}
              >
                <GiftTitleReveal
                  giftNumber={config.number}
                  giftTitle={config.title}
                  subtitle={config.subtitle}
                  recipientName={recipientName}
                  isGoldenTreasure={isGoldenTreasure}
                />
              </div>
              <div className="mt-4">
                <UniversalChristmasEnvelope
                  recipientName={recipientName}
                  senderName={senderName}
                  theme={config.envelope}
                  isRoyalGold={isGoldenTreasure}
                  onStartOpening={() => setEnvelopeOpening(true)}
                  onStartButterflyFlight={handleStartButterflyFlight}
                  onSkip={stage === 'butterflies' ? handleSkipButterflies : undefined}
                />
              </div>
            </div>
          )}

          {/* Stage 4: Unfolding Personalised Letter after all butterflies exit top edge */}
          {stage === 'letter' && (
            <PersonalisedChristmasLetter
              giftNumber={config.number}
              giftTitle={config.title}
              headline={greeting.headline}
              paragraphs={greeting.paragraphs}
              senderName={senderName}
              personalMessage={personalMessage}
              hasMemeVideo={Boolean(config.video)}
              isGoldenTreasure={isGoldenTreasure}
              saving={saving}
              feedback={feedback}
              onWatchMeme={() => setMemeOpen(true)}
              onReplayButterflies={handleReplayButterflies}
              onReplayGift={handleReplayGift}
              onSaveCard={() => void handleSaveCard()}
              onDownloadTicket={isGoldenTreasure ? () => void handleDownloadTicket() : undefined}
              onShare={() => void handleShare()}
              onReplayDelivery={isPreview ? undefined : onReplayDelivery}
              onSendToFriend={isPreview ? undefined : onSendToFriend}
              onEnterAgain={isPreview ? undefined : onEnterAgain}
            />
          )}
        </div>
      </div>

      {/* Full-viewport fixed butterfly flight overlay — NEVER clipped by card container! */}
      <ButterflyExperience
        active={stage === 'butterflies'}
        palette={config.butterfly}
        origin={butterflyOrigin}
        skipNonce={butterflySkipNonce}
        onComplete={handleButterfliesComplete}
      />

      {/* Full-screen lazy-loaded Gift Meme Video Overlay (ducks & resumes BGM automatically!) */}
      <GiftMemeModal
        open={memeOpen}
        videoUrl={config.video}
        giftNumber={config.number}
        giftTitle={config.title}
        isGoldenTreasure={isGoldenTreasure}
        onClose={() => setMemeOpen(false)}
        onSendToFriend={isPreview ? undefined : onSendToFriend}
        onAudioStart={onMemeAudioStart ?? ((ready) => ready())}
        onAudioEnd={() => onMemeAudioEnd?.()}
      />
    </>
  );
}
