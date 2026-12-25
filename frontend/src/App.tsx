import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Download, Gift, Loader2, LogOut, RotateCw, Share2, Sparkles } from 'lucide-react';
import { RecoveryCodeNotice, ReturningVisitorModal } from './components/AuthModals/ReturningVisitorModal';
import { BackgroundMusicControl } from './components/BackgroundMusic/BackgroundMusicControl';
import { ChristmasBackground } from './components/ChristmasBackground/ChristmasBackground';
import { GiftExperience } from './components/GiftExperiences/GiftExperience';
import { GreetingCard } from './components/GreetingCard/GreetingCard';
import { InviteEnvelope } from './components/InviteEnvelope/InviteEnvelope';
import { ProfileMenu } from './components/ProfileMenu/ProfileMenu';
import { SendToFriendModal } from './components/SendToFriend/SendToFriendModal';
import { SnowCanvas } from './components/SnowEngine/SnowCanvas';
import type { SnowControllerHandle } from './components/SnowEngine/snowTypes';
import { WelcomeForm } from './components/WelcomeForm/WelcomeForm';
import { GIFT_CONFIG_MAP, getGiftGreetingMessage, type GiftId } from './config/gifts';
import { SITE_CONFIG } from './config/site';
import { useBackgroundMusic } from './hooks/useBackgroundMusic';
import {
  claimGift,
  fetchAdminStatus,
  fetchInvitation,
  fetchSession,
  logoutVisitor,
  markGiftOpened,
  recordDeliveryReplay,
  recordGreetingDownload,
  type AssignedGift,
  type EnterVisitorResponse,
  type SessionResponse,
} from './services/api';
import type { ActiveInvitation, ExperiencePhase } from './types/experience';
import { generateRequestId, prefersReducedMotion } from './utils/device';
import { generateGiftCardPng } from './utils/greetingCardPng';

const LazyGiftCarousel3D = lazy(() =>
  import('./components/GiftCarousel3D/GiftCarousel3D').then((m) => ({ default: m.GiftCarousel3D }))
);
const LazyAdminDashboard = lazy(() =>
  import('./components/AdminDashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LazyAdminVerifyModal = lazy(() =>
  import('./components/AdminDashboard/AdminVerifyModal').then((m) => ({ default: m.AdminVerifyModal }))
);

type AppRouteView = 'welcome' | 'carousel' | 'returning' | 'admin-verify' | 'admin-dashboard';

function parseInviteIdFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/s\/([A-Za-z0-9_\-]{6,32})\/?$/);
  return match ? match[1] : null;
}

function parseDevPreviewGift(): GiftId | null {
  if (!import.meta.env.DEV) return null;
  const raw = new URLSearchParams(window.location.search).get('previewGift');
  if (!raw) return null;
  const padded = raw.trim().padStart(2, '0');
  const candidate = `gift_${padded}` as GiftId;
  return candidate in GIFT_CONFIG_MAP ? candidate : null;
}

const PHASE_CAPTIONS: Partial<Record<ExperiencePhase, string>> = {
  SPINNING: 'Finding your lucky surprise…',
  SANTA_APPROACHING: 'Santa is arriving through the winter sky…',
  GIFT_SELECTED: 'Your lucky gift has been chosen.',
  SANTA_DELIVERING: 'Santa is delivering your present…',
  SANTA_DEPARTING: 'Wishing you a magical Christmas…',
  GIFT_UNWRAPPING: 'Unwrapping your surprise…',
};

export default function App() {
  const snowRef = useRef<SnowControllerHandle | null>(null);
  const carouselSectionRef = useRef<HTMLDivElement | null>(null);
  const claimLockRef = useRef(false);
  const activeRequestIdRef = useRef<string | null>(null);
  const skipTimerRef = useRef<number | null>(null);

  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<AppRouteView>('welcome');
  const [phase, setPhase] = useState<ExperiencePhase>('WELCOME');

  const [visitorName, setVisitorName] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [assignedGift, setAssignedGift] = useState<AssignedGift | null>(null);
  const [deliveryRunId, setDeliveryRunId] = useState(0);
  const [skipNonce, setSkipNonce] = useState(0);
  const [showSkip, setShowSkip] = useState(false);
  const [shakeImpulse, setShakeImpulse] = useState<{ id: number; strength: number } | null>(null);

  const [showGreeting, setShowGreeting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [totpRequired, setTotpRequired] = useState(false);

  // Modals & Sharing
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

  // Personalised invitation route (/s/:inviteId)
  const [activeInvitation, setActiveInvitation] = useState<ActiveInvitation | null>(null);
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [previewInvitation, setPreviewInvitation] = useState<ActiveInvitation | null>(null);
  const [devPreviewGift, setDevPreviewGift] = useState<GiftId | null>(() => parseDevPreviewGift());

  // Persistent root background music (pauses inside private admin dashboard)
  const music = useBackgroundMusic(view === 'admin-dashboard');

  const effectiveSenderName = activeInvitation?.senderName?.trim() || SITE_CONFIG.defaultSenderName;
  const effectivePersonalMsg = activeInvitation?.personalMessage?.trim() || null;

  const isAnimating = useMemo(
    () =>
      phase === 'CLAIM_PENDING' ||
      phase === 'SPINNING' ||
      phase === 'SANTA_APPROACHING' ||
      phase === 'GIFT_SELECTED' ||
      phase === 'SANTA_DELIVERING' ||
      phase === 'SANTA_DEPARTING' ||
      phase === 'GIFT_UNWRAPPING',
    [phase]
  );

  // Hydrate session, admin status, and optional /s/:inviteId invitation link
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const inviteId = parseInviteIdFromUrl();
      try {
        const [sessionRes, adminRes, inviteRes] = await Promise.all([
          fetchSession().catch(() => null),
          fetchAdminStatus().catch(() => null),
          inviteId ? fetchInvitation(inviteId).catch(() => null) : Promise.resolve(null),
        ]);
        if (!mounted) return;

        if (inviteRes) {
          setActiveInvitation({
            inviteId: inviteRes.inviteId,
            senderName: inviteRes.senderName,
            recipientName: inviteRes.recipientName,
            personalMessage: inviteRes.personalMessage,
            expiresAt: inviteRes.expiresAt,
          });
          setShowEnvelope(true);
        }

        if (adminRes?.totpRequired) setTotpRequired(true);
        if (adminRes?.authenticated) {
          setView('admin-dashboard');
          setBooting(false);
          return;
        }

        if (sessionRes?.authenticated && sessionRes.visitor) {
          setAuthenticated(true);
          setVisitorName(sessionRes.visitor.name);
          if (sessionRes.assignedGift) {
            setAssignedGift(sessionRes.assignedGift);
            setView('returning');
            setPhase('RETURNING_VISITOR');
          } else {
            setView('carousel');
            setPhase('CAROUSEL_IDLE');
          }
        }
      } finally {
        if (mounted) setBooting(false);
      }
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (view !== 'carousel' || !carouselSectionRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        carouselSectionRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }
      );
    }, carouselSectionRef);
    return () => ctx.revert();
  }, [view]);

  // Show discreet Skip Animation button ~2.4s after delivery starts
  useEffect(() => {
    if (skipTimerRef.current) {
      window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = null;
    }
    if (isAnimating && phase !== 'CLAIM_PENDING') {
      skipTimerRef.current = window.setTimeout(() => setShowSkip(true), 2400);
    } else {
      setShowSkip(false);
    }
    return () => {
      if (skipTimerRef.current) window.clearTimeout(skipTimerRef.current);
    };
  }, [isAnimating, phase]);

  const applySessionResult = useCallback((session: SessionResponse, showReturning = true) => {
    if (!session.authenticated || !session.visitor) return;
    setAuthenticated(true);
    setVisitorName(session.visitor.name);
    setAssignedGift(session.assignedGift);
    setShowSignInModal(false);
    setShowGreeting(false);
    if (session.assignedGift && showReturning) {
      setView('returning');
      setPhase('RETURNING_VISITOR');
    } else {
      setView('carousel');
      setPhase('CAROUSEL_IDLE');
    }
  }, []);

  const handleVisitorEntered = useCallback((res: EnterVisitorResponse) => {
    if (res.recoveryCode) {
      setRecoveryCode(res.recoveryCode);
    }
    if (res.visitor) {
      setAuthenticated(true);
      setVisitorName(res.visitor.name);
      setAssignedGift(res.assignedGift ?? null);
      snowRef.current?.emitSwirlTransition();
      if (res.assignedGift) {
        setView('returning');
        setPhase('RETURNING_VISITOR');
      } else {
        setPhase('REGISTERED');
        setView('carousel');
        window.setTimeout(() => setPhase('CAROUSEL_IDLE'), 120);
      }
    }
  }, []);

  const handleAdminChallenge = useCallback(async () => {
    try {
      const status = await fetchAdminStatus();
      setTotpRequired(Boolean(status.totpRequired));
    } catch {
      // Proceed with password verification
    }
    setView('admin-verify');
  }, []);

  const handleDiscoverGift = useCallback(async () => {
    music.attemptStartFromGesture();
    if (claimLockRef.current || isAnimating || showGreeting) return;
    if (assignedGift) {
      // Already claimed — replay the EXACT assigned gift safely without claiming again
      setView('carousel');
      setDeliveryRunId((r) => r + 1);
      return;
    }

    claimLockRef.current = true;
    setClaimError(null);
    setPhase('CLAIM_PENDING');
    const reqId = generateRequestId();
    activeRequestIdRef.current = reqId;
    try {
      const res = await claimGift(
        reqId,
        activeInvitation?.inviteId && activeInvitation.inviteId !== 'preview'
          ? activeInvitation.inviteId
          : null
      );
      setAssignedGift(res.assignedGift);
      setDeliveryRunId((r) => r + 1);
    } catch (err) {
      setClaimError(
        err instanceof Error ? err.message : 'Unable to discover your gift right now.'
      );
      claimLockRef.current = false;
      setPhase('CAROUSEL_IDLE');
      activeRequestIdRef.current = null;
    }
  }, [assignedGift, isAnimating, showGreeting, activeInvitation?.inviteId, music]);

  const handleCarouselSpinStart = useCallback((cx: number, cy: number) => {
    snowRef.current?.emitRimBurst(cx, cy, Math.min(200, window.innerWidth * 0.28));
  }, []);

  const handleGoldenBurst = useCallback((cx: number, cy: number) => {
    snowRef.current?.emitGoldenBurst(cx, cy);
  }, []);

  const handleSnowballImpact = useCallback(
    (_x: number, _y: number, vx: number, vy: number) => {
      const speed = Math.hypot(vx, vy);
      if (speed > 2.5) {
        setShakeImpulse({ id: Date.now() + Math.random(), strength: Math.min(6, speed / 4) });
      }
    },
    []
  );

  const handleDeliveryComplete = useCallback(() => {
    setShowGreeting(true);
    setShowSkip(false);
    claimLockRef.current = false;
    void markGiftOpened(activeRequestIdRef.current ?? undefined)
      .then((updated) => {
        if (updated.assignedGift) setAssignedGift(updated.assignedGift);
      })
      .catch(() => {});
  }, []);

  const handleReplayDelivery = useCallback(() => {
    if (!assignedGift) return;
    setShowGreeting(false);
    setView('carousel');
    void recordDeliveryReplay().catch(() => {});
    setDeliveryRunId((r) => r + 1);
  }, [assignedGift]);

  const handleViewMyGift = useCallback(() => {
    if (!assignedGift) return;
    setPhase('GIFT_REVEALED');
    setShowGreeting(true);
  }, [assignedGift]);

  const handleDownloadGreetingDirect = useCallback(async () => {
    if (!assignedGift) return;
    const cfg = GIFT_CONFIG_MAP[assignedGift.giftId];
    const now = new Date();
    const nextYear = now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1;
    const g = getGiftGreetingMessage(assignedGift.giftId, visitorName, nextYear);
    const blob = await generateGiftCardPng({
      giftId: assignedGift.giftId,
      giftNumber: cfg.number,
      giftTitle: cfg.title,
      headline: g.headline,
      paragraphs: g.paragraphs,
      senderName: effectiveSenderName,
      personalMessage: effectivePersonalMsg,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Christmas-Gift-${cfg.number}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    void recordGreetingDownload().catch(() => {});
  }, [assignedGift, visitorName, effectiveSenderName, effectivePersonalMsg]);

  const handleShareDirect = useCallback(async () => {
    const cleanShareUrl = window.location.origin;
    const shareText = 'Some gifts are meant to be discovered — Christmas Unwrapped.';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Christmas Unwrapped',
          text: shareText,
          url: cleanShareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${cleanShareUrl}`);
      }
    } catch {
      // User cancelled share
    }
  }, []);

  const handleLogoutVisitor = useCallback(async () => {
    try {
      await logoutVisitor();
    } catch {
      // Clear local state regardless
    }
    setAuthenticated(false);
    setVisitorName('');
    setAssignedGift(null);
    setShowGreeting(false);
    setRecoveryCode(null);
    setDeliveryRunId(0);
    claimLockRef.current = false;
    setView('welcome');
    setPhase('WELCOME');
  }, []);

  const isOverlayOpen =
    phase === 'GIFT_UNWRAPPING' ||
    showGreeting ||
    showEnvelope ||
    Boolean(previewInvitation) ||
    Boolean(devPreviewGift);
  const isAdminView = view === 'admin-dashboard' || view === 'admin-verify';
  const showProfileButton =
    !booting &&
    !isAdminView &&
    !showEnvelope &&
    !showGreeting &&
    !previewInvitation &&
    !devPreviewGift;
  const showMusicControl = !booting && view !== 'admin-dashboard';

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#050A12]">
      {/* Persistent Photorealistic Winter Environment & Interactive Claude-Style Snowfall */}
      <ChristmasBackground
        dimmed={phase === 'GIFT_UNWRAPPING' || showGreeting}
        carouselMode={view === 'carousel' && !showGreeting}
      />
      <SnowCanvas
        ref={snowRef}
        paused={view === 'admin-dashboard'}
        hideHint={isOverlayOpen || isAdminView || view === 'returning' || showSendModal || showSignInModal}
        enableLampTint={view === 'welcome'}
        onSnowballImpact={handleSnowballImpact}
      />

      {/* Persistent Floating Background Music Control */}
      {showMusicControl && (
        <BackgroundMusicControl music={music} offsetForProfile={showProfileButton} />
      )}

      {/* Discreet Top-Right Profile Menu */}
      {showProfileButton && (
        <ProfileMenu
          authenticated={authenticated}
          visitorName={visitorName}
          hasClaimedGift={Boolean(assignedGift)}
          onViewMyGift={handleViewMyGift}
          onReplayDelivery={handleReplayDelivery}
          onSendToFriend={() => setShowSendModal(true)}
          onDownloadGreeting={() => void handleDownloadGreetingDirect()}
          onOpenSignIn={() => setShowSignInModal(true)}
          onLogout={() => void handleLogoutVisitor()}
          onNameUpdated={(sess) => applySessionResult(sess, false)}
        />
      )}

      {/* Main Content */}
      <main className="relative min-h-[100dvh] w-full">
        {booting && (
          <div className="relative z-20 flex min-h-[100dvh] items-center justify-center">
            <p className="font-display text-2xl italic tracking-wide text-[#E8D3AA]">
              Christmas Unwrapped
            </p>
          </div>
        )}

        {/* Personalised Share Link Opening Envelope */}
        {!booting && showEnvelope && activeInvitation && (
          <InviteEnvelope
            invitation={activeInvitation}
            onSwirl={() => snowRef.current?.emitSwirlTransition()}
            onComplete={() => setShowEnvelope(false)}
          />
        )}

        {/* Welcome / Visitor Entry */}
        {!booting && (view === 'welcome' || view === 'admin-verify') && (
          <WelcomeForm
            invitation={activeInvitation}
            onGestureStart={music.attemptStartFromGesture}
            onEntered={handleVisitorEntered}
            onOpenSignIn={() => setShowSignInModal(true)}
            onAdminChallenge={() => void handleAdminChallenge()}
          />
        )}

        {/* Returning Visitor Screen */}
        {!booting && view === 'returning' && assignedGift && !showGreeting && (
          <div
            data-snow-ignore="true"
            className="relative z-20 flex min-h-[100dvh] items-center justify-center px-5 py-10 safe-pt safe-pb"
          >
            <div className="luxury-panel w-full max-w-[460px] rounded-[24px] p-6 text-center text-[#F4F7FA] sm:p-8">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.24em] text-[#D4AF75]">
                Your Christmas Surprise
              </p>
              <h1 className="font-display mt-2 text-[clamp(2rem,6vw,2.65rem)] font-medium leading-tight text-[#F5EFE5]">
                Welcome back, <span className="italic text-[#E8D3AA]">{visitorName}</span>.
              </h1>
              <p className="mt-2 text-sm font-light text-[#F4F7FA]/80">
                Santa has already delivered your Christmas surprise.
              </p>

              <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#12372A]/60 px-5 py-2 text-sm font-semibold tracking-[0.14em] text-[#E8D3AA]">
                <Gift className="h-4 w-4 text-[#D4AF75]" />
                <span>Your Gift: No. {assignedGift.giftNumber}</span>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleViewMyGift}
                  className="btn-burgundy-luxe flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-[#F5EFE5]"
                >
                  <Sparkles className="h-4 w-4 text-[#E8D3AA]" />
                  View My Gift
                </button>

                <button
                  type="button"
                  onClick={handleReplayDelivery}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#D4AF75]/45 bg-[#050A12]/55 text-xs font-medium text-[#E8D3AA] transition hover:border-[#D4AF75]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Replay Santa&apos;s Delivery
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleDownloadGreetingDirect()}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#1D754E]/55 bg-[#12372A]/80 text-xs font-medium text-[#F5EFE5]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#E8D3AA]" />
                    Save Greeting
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareDirect()}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#D4AF75]/35 bg-[#050A12]/55 text-xs font-medium text-[#E8D3AA]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share Greeting
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogoutVisitor()}
                  className="mt-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 text-xs font-light text-[#F4F7FA]/65 hover:text-[#F5EFE5]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3D Numbered Carousel & Santa Delivery Stage */}
        {!booting && view === 'carousel' && (
          <div
            ref={carouselSectionRef}
            className="relative z-20 flex min-h-[100dvh] w-full flex-col items-center justify-center px-3 pb-14 pt-12 safe-pt sm:px-6 sm:pb-12 sm:pt-10"
          >
            <header
              className={`mb-1 text-center transition-opacity duration-500 sm:mb-2 ${
                phase === 'GIFT_UNWRAPPING' || showGreeting ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <h1 className="font-display title-cinema-shadow text-[clamp(2rem,6vw,3.15rem)] font-medium leading-tight tracking-[-0.01em] text-[#F5EFE5]">
                For you, <span className="italic text-[#E8D3AA]">{visitorName}</span>.
              </h1>
              <p className="mt-1 text-[13px] font-medium tracking-[0.12em] text-[#E8D3AA]/90 sm:text-sm">
                10 Gifts. 1 Lucky Surprise.
              </p>
              <p className="mt-0.5 text-[12px] font-light tracking-[0.03em] text-[#F4F7FA]/72">
                {PHASE_CAPTIONS[phase] ?? 'Somewhere among these ten presents is one meant especially for you.'}
              </p>
            </header>

            <Suspense
              fallback={
                <div className="flex h-[clamp(300px,48vh,470px)] w-full items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#D4AF75]" />
                </div>
              }
            >
              <LazyGiftCarousel3D
                assignedGiftId={assignedGift?.giftId ?? null}
                deliveryRunId={deliveryRunId}
                recipientName={visitorName}
                senderName={effectiveSenderName}
                skipNonce={skipNonce}
                shakeImpulse={shakeImpulse}
                onPhaseChange={setPhase}
                onSpinStart={handleCarouselSpinStart}
                onGoldenBurst={handleGoldenBurst}
                onDeliveryComplete={handleDeliveryComplete}
              />
            </Suspense>

            {/* Primary CTA or discreet Skip Animation control */}
            <div
              className={`-mt-2 flex flex-col items-center gap-2 text-center transition-opacity duration-500 ${
                phase === 'GIFT_UNWRAPPING' || showGreeting ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              {!isAnimating ? (
                <>
                  <button
                    type="button"
                    disabled={isAnimating || showGreeting}
                    onClick={() => void handleDiscoverGift()}
                    className="btn-burgundy-luxe flex min-h-[50px] min-w-[228px] items-center justify-center gap-2 rounded-full px-7 py-3 text-[14px] font-medium tracking-[0.08em] text-[#F5EFE5]"
                  >
                    <Sparkles className="h-4 w-4 text-[#E8D3AA]" />
                    <span>Discover Your Gift</span>
                  </button>
                  <p className="text-[11px] font-light tracking-wide text-[#F4F7FA]/50">
                    Drag to admire the ten numbered presents before discovering yours
                  </p>
                </>
              ) : (
                <div className="flex min-h-[50px] flex-col items-center justify-center gap-2">
                  <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#E8D3AA]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF75]" />
                    {assignedGift && (phase === 'GIFT_SELECTED' || phase === 'SANTA_DELIVERING' || phase === 'SANTA_DEPARTING')
                      ? `Gift No. ${assignedGift.giftNumber}`
                      : 'Preparing your lucky gift'}
                  </p>
                  {showSkip && (
                    <button
                      type="button"
                      onClick={() => setSkipNonce((n) => n + 1)}
                      className="min-h-[34px] rounded-full border border-[#D4AF75]/35 bg-[#050A12]/65 px-4 text-[11px] font-medium text-[#E8D3AA]/85 transition hover:border-[#D4AF75] hover:text-white"
                    >
                      Skip Animation
                    </button>
                  )}
                </div>
              )}

              {claimError && (
                <p
                  role="alert"
                  className="max-w-xs rounded-xl border border-[#9E3548]/60 bg-[#591522]/75 px-3.5 py-2 text-xs text-[#F5EFE5]"
                >
                  {claimError}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Revealed Unique Interactive Gift Experience (Gifts 01–10) */}
        {!booting && showGreeting && assignedGift && (
          <GiftExperience
            giftId={assignedGift.giftId}
            recipientName={visitorName}
            senderName={effectiveSenderName}
            personalMessage={effectivePersonalMsg}
            onReplayDelivery={handleReplayDelivery}
            onSendToFriend={() => setShowSendModal(true)}
            onLogout={() => void handleLogoutVisitor()}
          />
        )}

        {/* Development-Only Individual Gift Preview (?previewGift=01..10) */}
        {import.meta.env.DEV && devPreviewGift && (
          <GiftExperience
            giftId={devPreviewGift}
            recipientName="Alex"
            senderName={SITE_CONFIG.defaultSenderName}
            isPreview
            onClosePreview={() => setDevPreviewGift(null)}
          />
        )}

        {/* Live Send-to-a-Friend Preview Greeting */}
        {previewInvitation && (
          <GreetingCard
            visitorName={previewInvitation.recipientName || 'Friend'}
            giftNumber="07"
            senderName={previewInvitation.senderName}
            personalMessage={previewInvitation.personalMessage}
            isPreview
            onReplayDelivery={() => {}}
            onSendToFriend={() => {}}
            onLogout={() => {}}
            onClosePreview={() => setPreviewInvitation(null)}
          />
        )}

        {/* Returning Visitor Sign-In Modal */}
        {showSignInModal && (
          <ReturningVisitorModal
            onSuccess={(sess) => applySessionResult(sess, true)}
            onClose={() => setShowSignInModal(false)}
          />
        )}

        {/* Send to a Friend Personalisation Panel */}
        {showSendModal && (
          <SendToFriendModal
            defaultSenderName={visitorName || SITE_CONFIG.defaultSenderName}
            onClose={() => setShowSendModal(false)}
            onPreviewSurprise={(preview) => {
              setShowSendModal(false);
              setPreviewInvitation(preview);
            }}
          />
        )}

        {/* Private Recovery Code Banner (shown once right after registration) */}
        {recoveryCode && !isAdminView && !showGreeting && (
          <RecoveryCodeNotice
            recoveryCode={recoveryCode}
            onDismiss={() => setRecoveryCode(null)}
          />
        )}

        {/* Private Admin Verification Modal */}
        {!booting && view === 'admin-verify' && (
          <Suspense fallback={null}>
            <LazyAdminVerifyModal
              totpRequired={totpRequired}
              onSuccess={() => setView('admin-dashboard')}
              onCancel={() => setView('welcome')}
            />
          </Suspense>
        )}

        {/* Santa's Private Dashboard */}
        {!booting && view === 'admin-dashboard' && (
          <Suspense
            fallback={
              <div className="flex min-h-[100dvh] items-center justify-center bg-[#050A12] text-sm text-[#D4AF75]">
                Loading dashboard…
              </div>
            }
          >
            <LazyAdminDashboard
              onLogout={() => setView('welcome')}
              onUnauthorized={() => setView('welcome')}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
