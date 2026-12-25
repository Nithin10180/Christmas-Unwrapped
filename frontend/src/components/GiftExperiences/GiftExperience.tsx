import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Loader2, X } from 'lucide-react';
import { GIFT_CONFIG_MAP, getGiftGreetingMessage, type GiftId } from '../../config/gifts';
import { recordGreetingDownload } from '../../services/api';
import { prefersReducedMotion } from '../../utils/device';
import { generateGiftCardPng } from '../../utils/greetingCardPng';
import { GiftMessage } from './GiftMessage';

const LazyTeddyBear = lazy(() => import('./TeddyBear').then((m) => ({ default: m.TeddyBear })));
const LazyRoseBouquet = lazy(() => import('./RoseBouquet').then((m) => ({ default: m.RoseBouquet })));
const LazyChocolateBox = lazy(() => import('./ChocolateBox').then((m) => ({ default: m.ChocolateBox })));
const LazySnowGlobe = lazy(() => import('./SnowGlobe').then((m) => ({ default: m.SnowGlobe })));
const LazyChristmasCake = lazy(() => import('./ChristmasCake').then((m) => ({ default: m.ChristmasCake })));
const LazyChristmasCandle = lazy(() => import('./ChristmasCandle').then((m) => ({ default: m.ChristmasCandle })));
const LazyWishingStar = lazy(() => import('./WishingStar').then((m) => ({ default: m.WishingStar })));
const LazyChristmasBlessing = lazy(() => import('./ChristmasBlessing').then((m) => ({ default: m.ChristmasBlessing })));
const LazyHotChocolate = lazy(() => import('./HotChocolate').then((m) => ({ default: m.HotChocolate })));
const LazyGoldenEnvelope = lazy(() => import('./GoldenEnvelope').then((m) => ({ default: m.GoldenEnvelope })));

interface GiftExperienceProps {
  giftId: GiftId;
  recipientName: string;
  senderName: string;
  personalMessage?: string | null;
  isPreview?: boolean;
  onReplayDelivery?: () => void;
  onSendToFriend?: () => void;
  onLogout?: () => void;
  onClosePreview?: () => void;
}

export function GiftExperience({
  giftId,
  recipientName,
  senderName,
  personalMessage,
  isPreview = false,
  onReplayDelivery,
  onSendToFriend,
  onLogout,
  onClosePreview,
}: GiftExperienceProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [letterOpen, setLetterOpen] = useState(giftId !== 'gift_10');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const config = GIFT_CONFIG_MAP[giftId];
  const nextYear = useMemo(() => {
    const now = new Date();
    return now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1;
  }, []);
  const greeting = useMemo(
    () => getGiftGreetingMessage(giftId, recipientName, nextYear),
    [giftId, recipientName, nextYear]
  );

  useEffect(() => {
    setLetterOpen(giftId !== 'gift_10');
  }, [giftId, replayNonce]);

  useEffect(() => {
    if (!wrapRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrapRef.current,
        { opacity: 0, y: 18, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: 'power3.out' }
      );
    }, wrapRef);
    return () => ctx.revert();
  }, [giftId]);

  const handleSave = async () => {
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
      await handleSave();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setFeedback('Tap Save Card to share anywhere.');
      window.setTimeout(() => setFeedback(null), 2800);
    }
  };

  const handleReplay = () => {
    setReplayNonce((n) => n + 1);
  };

  const visualProps = { recipientName, senderName, replayNonce };

  const renderVisual = () => {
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
          <LazyGoldenEnvelope
            recipientName={recipientName}
            senderName={senderName}
            replayNonce={replayNonce}
            onLetterRevealed={() => setLetterOpen(true)}
          />
        );
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className={`fixed inset-0 z-50 flex justify-center overflow-y-auto px-3.5 safe-pt safe-pb sm:px-6 ${
        giftId === 'gift_10' && letterOpen ? 'items-start py-12 sm:py-14' : 'items-center py-6'
      }`}
      style={{
        background: 'radial-gradient(ellipse at 50% 42%, rgba(8,18,34,0.62) 0%, rgba(5,10,18,0.82) 100%)',
      }}
    >
      <div
        ref={wrapRef}
        className="relative flex w-full max-w-[590px] flex-col items-center pb-6"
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

        {/* Lazy-loaded bespoke gift artwork & interaction */}
        <Suspense
          fallback={
            <div className="flex h-[220px] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#D4AF75]" />
            </div>
          }
        >
          {renderVisual()}
        </Suspense>

        {/* For Gift 10, wait until visitor physically opens the golden wax seal before revealing the letter */}
        {letterOpen && (
          <GiftMessage
            giftNumber={config.number}
            giftTitle={config.title}
            headline={greeting.headline}
            paragraphs={greeting.paragraphs}
            senderName={senderName}
            personalMessage={personalMessage}
            saving={saving}
            feedback={feedback}
            isLongLetter={giftId === 'gift_10'}
            saveLabel={giftId === 'gift_10' ? 'Save My Letter' : 'Save Card'}
            onReplayGift={handleReplay}
            onSaveCard={() => void handleSave()}
            onShare={() => void handleShare()}
            onReplayDelivery={isPreview ? undefined : onReplayDelivery}
            onSendToFriend={isPreview ? undefined : onSendToFriend}
            onLogout={isPreview ? undefined : onLogout}
          />
        )}
      </div>
    </div>
  );
}
