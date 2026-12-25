import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Download, Gift, Loader2, LogIn, RotateCw, Share2, Sparkles } from 'lucide-react';
import { ChristmasBackground } from './components/ChristmasBackground/ChristmasBackground';
import {
  MagicalChristmasTree,
  type MagicalTreeHandle,
} from './components/ChristmasTree3D/MagicalChristmasTree';
import { GiftExperience } from './components/GiftExperiences/GiftExperience';
import { GreetingCard } from './components/GreetingCard/GreetingCard';
import { IntroVideo } from './components/IntroVideo/IntroVideo';
import { InviteEnvelope } from './components/InviteEnvelope/InviteEnvelope';
import { ProfileMenu } from './components/ProfileMenu/ProfileMenu';
import { SantaSkyFlyby } from './components/SantaFlyby/SantaSkyFlyby';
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

type AppRouteView = 'welcome' | 'carousel' | 'active-gift-summary' | 'admin-verify' | 'admin-dashboard';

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
  const treeRef = useRef<MagicalTreeHandle | null>(null);
  const carouselSectionRef = useRef<HTMLDivElement | null>(null);
  const claimLockRef = useRef(false);
  const activeRequestIdRef = useRef<string | null>(null);
  const skipTimerRef = useRef<number | null>(null);

  const [booting, setBooting] = useState(true);
  const [introStage, setIntroStage] = useState<'video' | 'santa' | 'done'>(() => {
    if (parseDevPreviewGift() || parseInviteIdFromUrl()) return 'done';
    try {
      if (window.sessionStorage.getItem('cu_intro_seen_v1') === '1') return 'done';
    } catch {
      // Ignore storage access errors
    }
    return 'video';
  });
  const [view, setView] = useState<AppRouteView>('welcome');
  const [phase, setPhase] = useState<ExperiencePhase>('WELCOME');
  const [formKey, setFormKey] = useState(0);

  const [visitorName, setVisitorName] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [assignedGift, setAssignedGift] = useState<AssignedGift | null>(null);
  const [deliveryRunId, setDeliveryRunId] = useState(0);
  const [skipNonce, setSkipNonce] = useState(0);
  const [showSkip, setShowSkip] = useState(false);
  const [shakeImpulse, setShakeImpulse] = useState<{ id: number; strength: number } | null>(null);

  const [showGreeting, setShowGreeting] = useState(false);
  const [openMemeDirectly, setOpenMemeDirectly] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [totpRequired, setTotpRequired] = useState(false);

  const [showSendModal, setShowSendModal] = useState(false);
  const [rideNonce, setRideNonce] = useState(0);
  const [ridingSanta, setRidingSanta] = useState(false);
  const [activeInvitation, setActiveInvitation] = useState<ActiveInvitation | null>(null);
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [previewInvitation, setPreviewInvitation] = useState<ActiveInvitation | null>(null);
  const [devPreviewGift, setDevPreviewGift] = useState<GiftId | null>(() => parseDevPreviewGift());

  // Persistent automatic looping background audio (silent during 101.mp4 intro & meme videos!)
  const music = useBackgroundMusic({
    pausedForAdmin: view === 'admin-dashboard',
    suspendedForIntro: introStage === 'video',
  });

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

  // Hydrate active session on refresh (preserves current session's gift — NO recovery code wall!)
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
          setIntroStage('done');
          setView('admin-dashboard');
          setBooting(false);
          return;
        }

        if (sessionRes?.authenticated && sessionRes.visitor) {
          setIntroStage('done');
          setAuthenticated(true);
          setVisitorName(sessionRes.visitor.name);
          if (sessionRes.assignedGift) {
            setAssignedGift(sessionRes.assignedGift);
            setView('active-gift-summary');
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

  const applySessionResult = useCallback((session: SessionResponse) => {
    if (!session.authenticated || !session.visitor) return;
    setAuthenticated(true);
    setVisitorName(session.visitor.name);
    setAssignedGift(session.assignedGift);
  }, []);

  const handleVisitorEntered = useCallback((res: EnterVisitorResponse) => {
    if (res.visitor) {
      setAuthenticated(true);
      setVisitorName(res.visitor.name);
      setAssignedGift(res.assignedGift ?? null);
      snowRef.current?.emitSwirlTransition();
      setPhase('REGISTERED');
      setView('carousel');
      window.setTimeout(() => setPhase('CAROUSEL_IDLE'), 120);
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
      // Fire magical golden trail from Christmas tree star straight toward the winning gift box!
      const starPt = treeRef.current?.getStarScreenPos();
      if (starPt && starPt.x > 0 && starPt.y > 0) {
        snowRef.current?.emitStarTrail(
          starPt.x,
          starPt.y,
          window.innerWidth * 0.5,
          window.innerHeight * 0.48,
          res.assignedGift.giftId === 'gift_10'
        );
      }
      if (res.assignedGift.giftId === 'gift_10') {
        snowRef.current?.emitGoldenSnowShift(5200);
        snowRef.current?.emitGoldenBurst(window.innerWidth * 0.5, window.innerHeight * 0.42);
      }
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

  const handleSantaNearPass = useCallback((sx: number, sy: number) => {
    snowRef.current?.emitWakeImpulse(sx, sy);
  }, []);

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
    setOpenMemeDirectly(false);
    setPhase('GIFT_REVEALED');
    setShowGreeting(true);
  }, [assignedGift]);

  const handleWatchMyMeme = useCallback(() => {
    if (!assignedGift) return;
    setOpenMemeDirectly(true);
    setPhase('GIFT_REVEALED');
    setShowGreeting(true);
  }, [assignedGift]);

  const handleIntroVideoComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem('cu_intro_seen_v1', '1');
    } catch {
      // Ignore storage access errors
    }
    if (prefersReducedMotion()) {
      setIntroStage('done');
    } else {
      setIntroStage('santa');
    }
  }, []);

  const handleSantaSprinkleToStar = useCallback((sx: number, sy: number) => {
    const starPt = treeRef.current?.getStarScreenPos() ?? {
      x: window.innerWidth * 0.72,
      y: window.innerHeight * 0.24,
    };
    snowRef.current?.emitStarTrail(sx, sy, starPt.x, starPt.y, true);
    window.setTimeout(() => {
      treeRef.current?.igniteFromDust();
      snowRef.current?.emitGoldenSnowShift(3600);
    }, 380);
  }, []);

  const handleSantaIntroComplete = useCallback(() => {
    treeRef.current?.igniteFromDust();
    setIntroStage('done');
  }, []);

  const handleStarInteract = useCallback((sx: number, sy: number) => {
    snowRef.current?.emitGoldenBurst(sx, sy);
    snowRef.current?.emitGoldenSnowShift(4800);
    snowRef.current?.emitStarTrail(
      window.innerWidth * 0.12,
      window.innerHeight * 0.14,
      window.innerWidth * 0.88,
      window.innerHeight * 0.06,
      false
    );
  }, []);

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
      // Cancelled
    }
  }, []);

  /** Enter Again: clears current cookie session, resets form cleanly, keeps music playing! */
  const handleEnterAgain = useCallback(async () => {
    try {
      await logoutVisitor();
    } catch {
      // Continue resetting local session state
    }
    setAuthenticated(false);
    setVisitorName('');
    setAssignedGift(null);
    setShowGreeting(false);
    setOpenMemeDirectly(false);
    setDeliveryRunId(0);
    setClaimError(null);
    claimLockRef.current = false;
    activeRequestIdRef.current = null;
    setFormKey((k) => k + 1);
    setView('welcome');
    setPhase('WELCOME');
  }, []);

  const isOverlayOpen =
    introStage !== 'done' ||
    phase === 'GIFT_UNWRAPPING' ||
    showGreeting ||
    showEnvelope ||
    Boolean(previewInvitation) ||
    Boolean(devPreviewGift);
  const isAdminView = view === 'admin-dashboard' || view === 'admin-verify';
  const showProfileButton =
    !booting &&
    introStage === 'done' &&
    !isAdminView &&
    !showEnvelope &&
    !showGreeting &&
    !previewInvitation &&
    !devPreviewGift;

  // Dedicated opening-screen 3D Santa Flyby active during 'santa' intro & on Welcome (NEVER two Santas simultaneously!)
  const showWelcomeSantaFlyby =
    !booting &&
    introStage !== 'video' &&
    view === 'welcome' &&
    !showEnvelope &&
    !previewInvitation &&
    !devPreviewGift &&
    !showSendModal;

  const showChristmasTree =
    !booting &&
    introStage !== 'video' &&
    (view === 'welcome' || view === 'carousel') &&
    !isAdminView &&
    !showGreeting &&
    !devPreviewGift;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#050A12]">
      {/* Opening Full-Screen Mouse Introduction Video (101.mp4 — once per tab session!) */}
      {!booting && introStage === 'video' && (
        <IntroVideo
          onComplete={handleIntroVideoComplete}
          onWarmup={() => {
            // Preload carousel & Santa textures passively during intro video playback
            void import('./components/GiftCarousel3D/GiftCarousel3D');
          }}
        />
      )}

      {/* Persistent Alpine Village Backdrop */}
      <ChristmasBackground
        dimmed={phase === 'GIFT_UNWRAPPING' || showGreeting}
        carouselMode={view === 'carousel' && !showGreeting}
      />

      {/* Interactive 3D Christmas Tree & Brightest Magical Golden Star */}
      <MagicalChristmasTree
        ref={treeRef}
        visible={showChristmasTree}
        awaitingIgnition={introStage !== 'done'}
        interactive={introStage === 'done' && view === 'welcome' && !showEnvelope && !showSendModal}
        subtle={view === 'carousel'}
        onStarInteract={handleStarInteract}
      />

      {/* Cinematic Opening-Screen 3D Santa Flyby (5s intro dust-to-star -> ambient flybys + optional rear-camera ride!) */}
      <div className={ridingSanta ? 'pointer-events-none fixed inset-0 z-[36] bg-[#040914]/[0.96] transition-opacity duration-500' : 'pointer-events-none fixed inset-0 z-[14] opacity-0'}>
        <div
          className="h-full w-full"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(255,198,110,0.14) 0%, rgba(12,26,52,0.92) 52%, #030710 100%)',
          }}
        />
      </div>
      <div className={ridingSanta ? 'pointer-events-none fixed inset-0 z-[38]' : 'pointer-events-none fixed inset-0 z-[15]'}>
        <SantaSkyFlyby
          active={showWelcomeSantaFlyby}
          introMode={introStage === 'santa'}
          rideNonce={rideNonce}
          onNearPass={handleSantaNearPass}
          onSprinkleToStar={handleSantaSprinkleToStar}
          onIntroComplete={handleSantaIntroComplete}
          onRideStateChange={setRidingSanta}
        />
      </div>

      {/* Discreet Optional "Ride With Santa" toggle cleanly aligned opposite Menu on mobile / beside Menu on desktop */}
      {showWelcomeSantaFlyby && introStage === 'done' && (
        <div
          data-snow-ignore="true"
          className="fixed left-3.5 top-[max(0.85rem,env(safe-area-inset-top))] z-[46] sm:left-auto sm:right-[124px] sm:top-[max(1.25rem,env(safe-area-inset-top))]"
        >
          <button
            type="button"
            onClick={() => {
              music.attemptStartFromGesture();
              setRideNonce((n) => n + 1);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D4AF75]/38 bg-[#0B1628]/78 px-3 text-xs font-medium text-[#E8D3AA] shadow-lg backdrop-blur-md transition hover:border-[#D4AF75]/80 hover:bg-[#12223C] sm:px-3.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF75]" />
            <span className="hidden sm:inline">{ridingSanta ? 'Riding…' : 'Ride With Santa'}</span>
            <span className="sm:hidden">{ridingSanta ? 'Riding…' : 'Santa Ride'}</span>
          </button>
        </div>
      )}

      {/* Persistent 4-Layer Interactive Snowfall, Substantial Snowbank & Snowman Physics */}
      <SnowCanvas
        ref={snowRef}
        paused={view === 'admin-dashboard'}
        hideHint={isOverlayOpen || isAdminView || view === 'active-gift-summary' || showSendModal}
        enableLampTint={view === 'welcome'}
        onSnowballImpact={handleSnowballImpact}
      />

      {/* Discreet Top-Right Profile Menu (ZERO visible music controls anywhere!) */}
      {showProfileButton && (
        <ProfileMenu
          authenticated={authenticated}
          visitorName={visitorName}
          hasClaimedGift={Boolean(assignedGift)}
          onViewMyGift={handleViewMyGift}
          onReplayDelivery={handleReplayDelivery}
          onSendToFriend={() => setShowSendModal(true)}
          onDownloadGreeting={() => void handleDownloadGreetingDirect()}
          onEnterAgain={() => void handleEnterAgain()}
          onNameUpdated={applySessionResult}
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

        {/* Welcome / Visitor Entry (fades gracefully into view after Santa's opening sky ride!) */}
        {!booting && (view === 'welcome' || view === 'admin-verify') && (
          <div
            className={`transition-opacity duration-700 ${
              introStage === 'done' ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <WelcomeForm
              key={formKey}
              invitation={activeInvitation}
              onGestureStart={music.attemptStartFromGesture}
              onEntered={handleVisitorEntered}
              onAdminChallenge={() => void handleAdminChallenge()}
            />
          </div>
        )}

        {/* Active-Session Refresh Summary (NO recovery code or login wall — offers Enter Again!) */}
        {!booting && view === 'active-gift-summary' && assignedGift && !showGreeting && (
          <div
            data-snow-ignore="true"
            className="relative z-20 flex min-h-[100dvh] items-center justify-center px-5 py-10 safe-pt safe-pb"
          >
            <div className="luxury-panel w-full max-w-[468px] rounded-[24px] p-6 text-center text-[#F4F7FA] sm:p-8">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.24em] text-[#D4AF75]">
                Your Christmas Surprise
              </p>
              <h1 className="font-display mt-2 text-[clamp(2rem,6vw,2.65rem)] font-medium leading-tight text-[#F5EFE5]">
                Welcome back, <span className="italic text-[#E8D3AA]">{visitorName}</span>.
              </h1>
              <p className="mt-2 text-sm font-light text-[#F4F7FA]/82">
                {GIFT_CONFIG_MAP[assignedGift.giftId].subtitle}
              </p>

              <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#12372A]/65 px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#E8D3AA]">
                <Gift className="h-4 w-4 text-[#D4AF75]" />
                <span>
                  No. {assignedGift.giftNumber} · {GIFT_CONFIG_MAP[assignedGift.giftId].title}
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleViewMyGift}
                  className="btn-burgundy-luxe flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-[#F5EFE5]"
                >
                  <Sparkles className="h-4 w-4 text-[#E8D3AA]" />
                  View My Gift Again
                </button>

                {assignedGift && (
                  <button
                    type="button"
                    onClick={handleWatchMyMeme}
                    className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-xs font-bold tracking-wide ${
                      assignedGift.giftId === 'gift_10'
                        ? 'btn-meme-royal-gold text-[#3B180E]'
                        : 'btn-meme-red-gold text-[#FFF8EB]'
                    }`}
                  >
                    <Gift className="h-4 w-4" />
                    {assignedGift.giftId === 'gift_10'
                      ? 'Unlock Your Golden Surprise'
                      : 'Watch Your Gift Meme'}
                  </button>
                )}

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
                    Download Greeting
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
                  onClick={() => void handleEnterAgain()}
                  className="mt-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#D4AF75]/28 bg-transparent text-xs font-medium text-[#E8D3AA]/90 hover:border-[#D4AF75]/65 hover:text-[#F5EFE5]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Enter Again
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

        {/* Revealed Unique Interactive Gift Experience (Gifts 01–10 + Universal Envelopes + Large Butterflies + Meme Player!) */}
        {!booting && showGreeting && assignedGift && (
          <GiftExperience
            giftId={assignedGift.giftId}
            recipientName={visitorName}
            senderName={effectiveSenderName}
            personalMessage={effectivePersonalMsg}
            initialOpenMeme={openMemeDirectly}
            onMemeAudioStart={music.fadeOutAndPause}
            onMemeAudioEnd={music.resumeFromSavedPosition}
            onReplayDelivery={handleReplayDelivery}
            onSendToFriend={() => setShowSendModal(true)}
            onEnterAgain={() => void handleEnterAgain()}
          />
        )}

        {/* Development-Only Individual Gift Preview (?previewGift=01..10) */}
        {import.meta.env.DEV && devPreviewGift && (
          <GiftExperience
            giftId={devPreviewGift}
            recipientName="Alex"
            senderName={SITE_CONFIG.defaultSenderName}
            isPreview
            onMemeAudioStart={music.fadeOutAndPause}
            onMemeAudioEnd={music.resumeFromSavedPosition}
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
