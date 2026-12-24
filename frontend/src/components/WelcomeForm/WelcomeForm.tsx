import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Loader2, MapPin } from 'lucide-react';
import {
  ApiError,
  resolveCityFromCoords,
  submitVisitorEntry,
  type EnterVisitorResponse,
} from '../../services/api';
import { getDeviceCategory, prefersReducedMotion } from '../../utils/device';

interface WelcomeFormProps {
  onEntered: (res: EnterVisitorResponse) => void;
  onAdminChallenge: () => void;
}

const EMAIL_SIMPLE_REGEX = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,63}$/;

export function WelcomeForm({ onEntered, onAdminChallenge }: WelcomeFormProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLFormElement | null>(null);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [showCityInput, setShowCityInput] = useState(false);
  const [minorConsent, setMinorConsent] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedAge = age.trim() && /^\d+$/.test(age.trim()) ? parseInt(age.trim(), 10) : null;
  const isMinor = parsedAge !== null && parsedAge < 13;

  useEffect(() => {
    if (prefersReducedMotion() || !heroRef.current || !panelRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        heroRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }
      );
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 0.95, delay: 0.16, ease: 'power3.out' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const handleShareCity = () => {
    setLocNote(null);
    setShowCityInput(true);
    if (!('geolocation' in navigator)) {
      setLocNote('Automatic lookup is unavailable. You can enter your city manually.');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await resolveCityFromCoords(pos.coords.latitude, pos.coords.longitude);
          if (res.city) {
            setCity(res.city);
            setLocNote(`City set to ${res.city}. You may edit or clear it anytime.`);
          } else {
            setLocNote('Could not detect city. Feel free to enter it manually or leave it blank.');
          }
        } catch {
          setLocNote('City lookup unavailable right now. You may continue without it.');
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocLoading(false);
        setLocNote('Location not shared. You can type your city or continue directly.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your name to begin.');
      return;
    }

    const trimmedAge = age.trim();
    if (trimmedAge) {
      if (!/^\d+$/.test(trimmedAge)) {
        setError('Please enter a valid whole number for age.');
        return;
      }
      const numAge = parseInt(trimmedAge, 10);
      if (numAge < 1 || numAge > 120) {
        setError('Please enter an age between 1 and 120.');
        return;
      }
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^\d+$/.test(trimmedEmail) && !EMAIL_SIMPLE_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address, or leave it blank.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitVisitorEntry({
        name: trimmedName,
        age: trimmedAge || undefined,
        email: trimmedEmail || undefined,
        city: city.trim() || undefined,
        deviceCategory: getDeviceCategory(),
        minorConsentConfirmed: minorConsent,
      });

      if (res.flow === 'verify') {
        setEmail('');
        onAdminChallenge();
        return;
      }

      if (containerRef.current && !prefersReducedMotion()) {
        await gsap.to(containerRef.current, {
          opacity: 0,
          y: -14,
          duration: 0.45,
          ease: 'power2.in',
        });
      }
      onEntered(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to continue right now. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative z-20 flex min-h-[100dvh] w-full flex-col justify-between px-5 pb-16 pt-10 safe-pt md:justify-center md:px-14 lg:px-20 xl:px-28"
    >
      {/* Left-aligned cinematic composition on desktop; balanced portrait framing on mobile */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between md:flex-none md:items-start">
        {/* Title Opening */}
        <header
          ref={heroRef}
          className="mt-4 text-center md:mt-0 md:max-w-[500px] md:text-left"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#D4AF75]/90">
            Winter Edition
          </p>
          <h1 className="font-display title-cinema-shadow mt-2.5 text-[clamp(2.85rem,9.5vw,4.7rem)] font-medium leading-[0.98] tracking-[-0.015em] text-[#F5EFE5]">
            Christmas
            <br />
            <span className="italic text-[#E8D3AA]">Unwrapped</span>
          </h1>
          <p className="font-display mt-3.5 text-[clamp(1.12rem,3.6vw,1.38rem)] italic tracking-wide text-[#F4F7FA]/90">
            Some gifts are meant to be discovered.
          </p>
          <p className="mt-1.5 text-[13px] font-light tracking-[0.04em] text-[#D4AF75]/82">
            A little Christmas magic awaits you.
          </p>
        </header>

        {/* Translucent Midnight-Blue Frosted Glass Form */}
        <form
          ref={panelRef}
          onSubmit={handleSubmit}
          noValidate
          data-snow-ignore="true"
          className="luxury-panel mt-auto w-full max-w-[436px] self-center rounded-[20px] p-5 text-[#F4F7FA] sm:p-6 md:mt-7 md:self-start"
        >
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="visitor-name"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85"
              >
                Your Name <span className="text-[#D4AF75]">*</span>
              </label>
              <input
                id="visitor-name"
                name="visitorName"
                type="text"
                autoComplete="given-name"
                maxLength={80}
                required
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/52 px-3.5 py-2.5 text-[16px] text-[#F5EFE5] placeholder-[#F4F7FA]/38 transition focus:border-[#D4AF75]/85 focus:bg-[#050A12]/72 focus:outline-none focus:ring-1 focus:ring-[#D4AF75]/45"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="visitor-age"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85"
                >
                  Age <span className="font-normal normal-case tracking-normal text-[#F4F7FA]/45">(Optional)</span>
                </label>
                <input
                  id="visitor-age"
                  name="visitorAge"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  placeholder="Your age"
                  value={age}
                  onChange={(e) => setAge(e.target.value.replace(/[^\d]/g, ''))}
                  className="min-h-[48px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/52 px-3.5 py-2.5 text-[16px] text-[#F5EFE5] placeholder-[#F4F7FA]/38 transition focus:border-[#D4AF75]/85 focus:bg-[#050A12]/72 focus:outline-none focus:ring-1 focus:ring-[#D4AF75]/45"
                />
              </div>

              <div className="sm:col-span-7">
                <label
                  htmlFor="visitor-email"
                  className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85"
                >
                  Email <span className="font-normal normal-case tracking-normal text-[#F4F7FA]/45">(Optional)</span>
                </label>
                <input
                  id="visitor-email"
                  name="visitorEmail"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={160}
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/52 px-3.5 py-2.5 text-[16px] text-[#F5EFE5] placeholder-[#F4F7FA]/38 transition focus:border-[#D4AF75]/85 focus:bg-[#050A12]/72 focus:outline-none focus:ring-1 focus:ring-[#D4AF75]/45"
                />
              </div>
            </div>

            {isMinor && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#1D5441]/55 bg-[#12372A]/45 p-2.5 text-xs leading-snug text-[#E8D3AA]/90">
                <input
                  type="checkbox"
                  checked={minorConsent}
                  onChange={(e) => setMinorConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#D4AF75]"
                />
                <span>
                  For visitors under 13, optional email and city are skipped unless a parent or guardian confirms consent here.
                </span>
              </label>
            )}

            <div className="space-y-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleShareCity}
                  disabled={locLoading}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D4AF75]/28 bg-[#050A12]/42 px-3.5 text-xs font-medium tracking-wide text-[#E8D3AA]/90 transition hover:border-[#D4AF75]/65 hover:bg-[#050A12]/65 disabled:opacity-60"
                >
                  {locLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF75]" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 text-[#D4AF75]" />
                  )}
                  Share my city
                </button>
                <button
                  type="button"
                  onClick={() => setShowCityInput((v) => !v)}
                  className="min-h-[40px] text-xs font-light tracking-wide text-[#F4F7FA]/62 underline decoration-[#D4AF75]/45 underline-offset-4 transition hover:text-[#F5EFE5]"
                >
                  {showCityInput ? 'Hide city' : 'Enter manually'}
                </button>
              </div>

              {showCityInput && (
                <input
                  id="visitor-city"
                  name="visitorCity"
                  type="text"
                  maxLength={80}
                  placeholder="City (Optional)"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/52 px-3.5 py-2 text-[16px] text-[#F5EFE5] placeholder-[#F4F7FA]/38 transition focus:border-[#D4AF75]/80 focus:outline-none"
                />
              )}

              {locNote && (
                <p className="text-[11.5px] leading-snug text-[#E8D3AA]/75">{locNote}</p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#9E3548]/65 bg-[#591522]/65 px-3.5 py-2.5 text-xs text-[#F5EFE5]"
              >
                {error}
              </div>
            )}

            <div className="pt-1.5">
              <button
                type="submit"
                disabled={submitting}
                className="btn-burgundy-luxe flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-medium tracking-[0.06em] text-[#F5EFE5]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#E8D3AA]" />
                    <span>Preparing your evening…</span>
                  </>
                ) : (
                  <>
                    <span>Unwrap the Magic</span>
                    <ArrowRight className="h-4 w-4 text-[#E8D3AA]" />
                  </>
                )}
              </button>
            </div>

            <p className="pt-0.5 text-center text-[11px] font-light leading-relaxed text-[#F4F7FA]/50">
              Details are stored privately and deleted automatically after retention.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
