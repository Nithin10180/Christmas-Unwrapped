import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChristmasBackground } from './components/ChristmasBackground/ChristmasBackground';
import { GiftReveal } from './components/GiftReveal/GiftReveal';
import { GiftWheel } from './components/GiftWheel/GiftWheel';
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

// Lazy-load private admin dashboard & verification modal so public visitors stay ultra-light
const LazyAdminDashboard = lazy(() =>
  import('./components/AdminDashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LazyAdminVerifyModal = lazy(() =>
  import('./components/AdminDashboard/AdminVerifyModal').then((m) => ({ default: m.AdminVerifyModal }))
);

type AppView = 'welcome' | 'wheel' | 'admin-verify' | 'admin-dashboard';

export default function App() {
  const snowRef = useRef<SnowControllerHandle | null>(null);
  const wheelSectionRef = useRef<HTMLDivElement | null>(null);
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

  const [revealingGiftId, setRevealingGiftId] = useState<GiftId | null>(null);
  const [showGreeting, setShowGreeting] = useState(false);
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

        if (adminRes?.totpRequired) {
          setTotpRequired(true);
        }

        if (adminRes?.authenticated) {
          setView('admin-dashboard');
          setBooting(false);
          return;
        }

        if (sessionRes?.authenticated && sessionRes.visitor && sessionRes.progress) {
          setVisitorName(sessionRes.visitor.name);
          setProgress(sessionRes.progress);
          setView('wheel');

          // If the visitor refreshed while a gift was still being unwrapped, show their greeting
          // card right away without ever consuming an extra gift!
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

  // Gentle entrance reveal when entering the gift wheel
  useEffect(() => {
    if (view !== 'wheel' || !wheelSectionRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wheelSectionRef.current,
        { opacity: 0, y: 20, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.78, ease: 'power3.out' }
      );
    }, wheelSectionRef);
    return () => ctx.revert();
  }, [view]);

  const handleVisitorEntered = useCallback((res: EnterVisitorResponse) => {
    if (res.visitor && res.progress) {
      setVisitorName(res.visitor.name);
      setProgress(res.progress);
      snowRef.current?.emitSwirlTransition();
      setView('wheel');
    }
  }, []);

  const handleAdminChallenge = useCallback(async () => {
    try {
      const status = await fetchAdminStatus();
      setTotpRequired(Boolean(status.totpRequired));
    } catch {
      // Proceed with default password verification
    }
    setView('admin-verify');
  }, []);

  const handleRequestSpin = useCallback(async () => {
    const reqId = generateRequestId();
    activeRequestIdRef.current = reqId;
    const res = await spinGift(reqId);
    setProgress(res.progress);
    return {
      giftId: res.spin.giftId,
      slotIndex: res.spin.slotIndex,
      requestId: res.spin.requestId,
    };
  }, []);

  const handleWheelSpinStart = useCallback((rect: DOMRect) => {
    snowRef.current?.emitRimBurst(
      rect.left + rect.width * 0.5,
      rect.top + rect.height * 0.5,
      rect.width * 0.45
    );
  }, []);

  const handleWheelSpinComplete = useCallback(
    (result: { giftId: GiftId; slotIndex: number; requestId: string }) => {
      activeRequestIdRef.current = result.requestId;
      setRevealingGiftId(result.giftId);
    },
    []
  );

  const handleGoldenBurst = useCallback((cx: number, cy: number) => {
    snowRef.current?.emitGoldenBurst(cx, cy);
  }, []);

  const handleGiftRevealed = useCallback(() => {
    setRevealingGiftId(null);
    setShowGreeting(true);
  }, []);

  const handleSpinAgain = useCallback(async () => {
    const reqId = activeRequestIdRef.current ?? undefined;
    setShowGreeting(false);
    setRevealingGiftId(null);
    try {
      const updated = await completeSpin(reqId);
      if (updated.progress) {
        setProgress(updated.progress);
      }
    } catch {
      // Keep user on wheel cleanly; next spin handles state server-side
    } finally {
      activeRequestIdRef.current = null;
    }
  }, []);

  const isOverlayOpen = Boolean(revealingGiftId) || showGreeting;
  const isAdminDashboard = view === 'admin-dashboard';

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07152E]">
      {/* Persistent Winter World & Interactive Snowfall (never restarts across views!) */}
      <ChristmasBackground dimmed={isOverlayOpen} zoomed={view === 'wheel'} />
      <SnowCanvas ref={snowRef} paused={isAdminDashboard} hideHint={isOverlayOpen || isAdminDashboard || view === 'admin-verify'} />

      {/* Main Content (unlayered stacking context so overlays & dashboard sit cleanly above snowbank!) */}
      <main className="relative min-h-[100dvh] w-full">
        {booting && (
          <div className="relative z-20 flex min-h-[100dvh] items-center justify-center">
            <p className="font-festive title-christmas-glow text-2xl text-[#FFF8EB] opacity-90">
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

        {!booting && view === 'wheel' && (
          <div
            ref={wheelSectionRef}
            className="relative z-20 flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pb-20 pt-5 safe-pt sm:px-6 sm:pb-16 sm:pt-6"
          >
            <header className="mb-3 text-center sm:mb-4">
              <h1 className="font-festive title-christmas-glow text-[clamp(1.75rem,6vw,2.85rem)] leading-tight text-[#FFF8EB]">
                Welcome, {visitorName}! 🎄
              </h1>
              <p className="font-editorial mt-1.5 text-[clamp(0.98rem,3.1vw,1.2rem)] italic text-[#F4D58D] drop-shadow-[0_2px_8px_rgba(7,21,46,0.85)]">
                Your Christmas surprise is waiting.
              </p>
              <p className="mt-1 text-xs font-medium text-[#F4FAFF]/88 drop-shadow-[0_1px_5px_rgba(7,21,46,0.9)] sm:text-sm">
                Spin the wheel and discover your gift!
              </p>
            </header>

            <GiftWheel
              openedGifts={progress.cycleOpenedGifts}
              disabled={isOverlayOpen}
              onRequestSpin={handleRequestSpin}
              onSpinStart={handleWheelSpinStart}
              onSpinComplete={handleWheelSpinComplete}
            />
          </div>
        )}

        {!booting && revealingGiftId && (
          <GiftReveal
            giftId={revealingGiftId}
            onGoldenBurst={handleGoldenBurst}
            onRevealed={handleGiftRevealed}
          />
        )}

        {!booting && showGreeting && (
          <GreetingCard
            visitorName={visitorName}
            cycleOpenedCount={progress.cycleOpenedCount}
            onSpinAgain={() => void handleSpinAgain()}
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
              <div className="flex min-h-[100dvh] items-center justify-center bg-[#07152E] text-sm text-[#F4D58D]">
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
