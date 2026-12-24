import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Loader2, Sparkles } from 'lucide-react';
import { ChristmasBackground } from './components/ChristmasBackground/ChristmasBackground';
import { GreetingCard } from './components/GreetingCard/GreetingCard';
import { SnowCanvas } from './components/SnowEngine/SnowCanvas';
import type { SnowControllerHandle } from './components/SnowEngine/snowTypes';
import { WelcomeForm } from './components/WelcomeForm/WelcomeForm';
import type { GiftId } from './config/gifts';
import {
  completeSpin,
  fetchAdminStatus,
  fetchSession,
  spinGift,
  type EnterVisitorResponse,
  type VisitorProgress,
} from './services/api';
import { generateRequestId, prefersReducedMotion } from './utils/device';

// Lazy-load heavy 3D carousel & private admin views so landing screen stays ultra-fast
const LazyGiftCarousel3D = lazy(() =>
  import('./components/GiftCarousel3D/GiftCarousel3D').then((m) => ({ default: m.GiftCarousel3D }))
);
const LazyAdminDashboard = lazy(() =>
  import('./components/AdminDashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LazyAdminVerifyModal = lazy(() =>
  import('./components/AdminDashboard/AdminVerifyModal').then((m) => ({ default: m.AdminVerifyModal }))
);

type AppView = 'welcome' | 'carousel' | 'admin-verify' | 'admin-dashboard';

export default function App() {
  const snowRef = useRef<SnowControllerHandle | null>(null);
  const carouselSectionRef = useRef<HTMLDivElement | null>(null);
  const spinningLockRef = useRef(false);
  const activeRequestIdRef = useRef<string | null>(null);

  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<AppView>('welcome');
  const [visitorName, setVisitorName] = useState('');
  const [progress, setProgress] = useState<VisitorProgress>({
    currentCycle: 1,
    cycleOpenedGifts: [],
    cycleOpenedCount: 0,
    totalGiftsOpened: 0,
    cycleSize: 10,
    pendingSpin: null,
  });

  const [spinTarget, setSpinTarget] = useState<{
    giftId: GiftId;
    slotIndex: number;
    requestId: string;
  } | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isUnwrapping, setIsUnwrapping] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [totpRequired, setTotpRequired] = useState(false);

  // Restore retained anonymous visitor session (or active admin session) safely
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [sessionRes, adminRes] = await Promise.all([
          fetchSession().catch(() => null),
          fetchAdminStatus().catch(() => null),
        ]);
        if (!mounted) return;

        if (adminRes?.totpRequired) setTotpRequired(true);
        if (adminRes?.authenticated) {
          setView('admin-dashboard');
          setBooting(false);
          return;
        }

        if (sessionRes?.authenticated && sessionRes.visitor && sessionRes.progress) {
          setVisitorName(sessionRes.visitor.name);
          setProgress(sessionRes.progress);
          setView('carousel');

          if (sessionRes.progress.pendingSpin) {
            activeRequestIdRef.current = sessionRes.progress.pendingSpin.requestId;
            setShowGreeting(true);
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

  const handleVisitorEntered = useCallback((res: EnterVisitorResponse) => {
    if (res.visitor && res.progress) {
      setVisitorName(res.visitor.name);
      setProgress(res.progress);
      snowRef.current?.emitSwirlTransition();
      setView('carousel');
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
    if (spinningLockRef.current || isSpinning || isUnwrapping || showGreeting) return;
    spinningLockRef.current = true;
    setIsSpinning(true);
    setSpinError(null);
    const reqId = generateRequestId();
    activeRequestIdRef.current = reqId;
    try {
      const res = await spinGift(reqId);
      setProgress(res.progress);
      setSpinTarget({
        giftId: res.spin.giftId,
        slotIndex: res.spin.slotIndex,
        requestId: res.spin.requestId,
      });
    } catch (err) {
      setSpinError(err instanceof Error ? err.message : 'Unable to discover a gift right now.');
      spinningLockRef.current = false;
      setIsSpinning(false);
      activeRequestIdRef.current = null;
    }
  }, [isSpinning, isUnwrapping, showGreeting]);

  const handleCarouselSpinStart = useCallback((cx: number, cy: number) => {
    snowRef.current?.emitRimBurst(cx, cy, Math.min(200, window.innerWidth * 0.28));
  }, []);

  const handleCarouselSpinComplete = useCallback(() => {
    setIsSpinning(false);
    setIsUnwrapping(true);
  }, []);

  const handleGoldenBurst = useCallback((cx: number, cy: number) => {
    snowRef.current?.emitGoldenBurst(cx, cy);
  }, []);

  const handleUnwrapComplete = useCallback(() => {
    setShowGreeting(true);
  }, []);

  const handleDiscoverAnother = useCallback(async () => {
    const reqId = activeRequestIdRef.current ?? undefined;
    setShowGreeting(false);
    setIsUnwrapping(false);
    setSpinTarget(null);
    spinningLockRef.current = false;
    try {
      const updated = await completeSpin(reqId);
      if (updated.progress) setProgress(updated.progress);
    } catch {
      // Keep user on carousel smoothly
    } finally {
      activeRequestIdRef.current = null;
    }
  }, []);

  const isOverlayOpen = isUnwrapping || showGreeting;
  const isAdminDashboard = view === 'admin-dashboard';

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#050A12]">
      {/* Persistent Photorealistic Winter Environment & Interactive Snowfall */}
      <ChristmasBackground
        dimmed={isOverlayOpen}
        carouselMode={view === 'carousel' && !isOverlayOpen}
      />
      <SnowCanvas
        ref={snowRef}
        paused={isAdminDashboard}
        hideHint={isOverlayOpen || isAdminDashboard || view === 'admin-verify'}
        enableLampTint={view === 'welcome'}
      />

      {/* Main Content */}
      <main className="relative min-h-[100dvh] w-full">
        {booting && (
          <div className="relative z-20 flex min-h-[100dvh] items-center justify-center">
            <p className="font-display text-2xl italic tracking-wide text-[#E8D3AA]">
              Christmas Unwrapped
            </p>
          </div>
        )}

        {!booting && (view === 'welcome' || view === 'admin-verify') && (
          <WelcomeForm
            onEntered={handleVisitorEntered}
            onAdminChallenge={() => void handleAdminChallenge()}
          />
        )}

        {!booting && view === 'carousel' && (
          <div
            ref={carouselSectionRef}
            className="relative z-20 flex min-h-[100dvh] w-full flex-col items-center justify-center px-3 pb-14 pt-6 safe-pt sm:px-6 sm:pb-12 sm:pt-8"
          >
            {/* Refined Minimal Header */}
            <header
              className={`mb-1 text-center transition-opacity duration-500 sm:mb-2 ${
                isUnwrapping ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <h1 className="font-display title-cinema-shadow text-[clamp(2rem,6vw,3.15rem)] font-medium leading-tight tracking-[-0.01em] text-[#F5EFE5]">
                For you, <span className="italic text-[#E8D3AA]">{visitorName}</span>.
              </h1>
              <p className="mt-1 text-[13px] font-light tracking-[0.06em] text-[#F4F7FA]/78 sm:text-sm">
                Every gift holds a little Christmas magic.
              </p>
            </header>

            {/* Real Three.js PBR 3D Carousel & Unwrapping Stage */}
            <Suspense
              fallback={
                <div className="flex h-[clamp(300px,48vh,470px)] w-full items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#D4AF75]" />
                </div>
              }
            >
              <LazyGiftCarousel3D
                openedGifts={progress.cycleOpenedGifts}
                spinTarget={spinTarget}
                unwrapping={isUnwrapping}
                onSpinStart={handleCarouselSpinStart}
                onSpinComplete={handleCarouselSpinComplete}
                onUnwrapComplete={handleUnwrapComplete}
                onGoldenBurst={handleGoldenBurst}
              />
            </Suspense>

            {/* Refined CTA & Minimal Progress Indicator */}
            <div
              className={`-mt-2 flex flex-col items-center gap-2.5 text-center transition-opacity duration-500 ${
                isUnwrapping ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              <button
                type="button"
                disabled={isSpinning || isUnwrapping || showGreeting}
                onClick={() => void handleDiscoverGift()}
                className="btn-burgundy-luxe flex min-h-[50px] min-w-[228px] items-center justify-center gap-2 rounded-full px-7 py-3 text-[14px] font-medium tracking-[0.08em] text-[#F5EFE5]"
              >
                {isSpinning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#E8D3AA]" />
                    <span>Selecting…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#E8D3AA]" />
                    <span>Discover Your Gift</span>
                  </>
                )}
              </button>

              <p
                aria-live="polite"
                className="text-[11.5px] font-medium uppercase tracking-[0.2em] text-[#E8D3AA]/85"
              >
                {progress.cycleOpenedCount} / 10 gifts opened
              </p>

              {!isSpinning && progress.cycleOpenedCount === 0 && (
                <p className="text-[11px] font-light tracking-wide text-[#F4F7FA]/48">
                  Drag to explore the carousel before revealing your gift
                </p>
              )}

              {spinError && (
                <p
                  role="alert"
                  className="max-w-xs rounded-xl border border-[#9E3548]/60 bg-[#591522]/75 px-3.5 py-2 text-xs text-[#F5EFE5]"
                >
                  {spinError}
                </p>
              )}
            </div>
          </div>
        )}

        {!booting && showGreeting && (
          <GreetingCard
            visitorName={visitorName}
            cycleOpenedCount={progress.cycleOpenedCount}
            onSpinAgain={() => void handleDiscoverAnother()}
          />
        )}

        {!booting && view === 'admin-verify' && (
          <Suspense fallback={null}>
            <LazyAdminVerifyModal
              totpRequired={totpRequired}
              onSuccess={() => setView('admin-dashboard')}
              onCancel={() => setView('welcome')}
            />
          </Suspense>
        )}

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
