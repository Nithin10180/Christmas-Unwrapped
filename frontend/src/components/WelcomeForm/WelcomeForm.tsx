import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Loader2, MapPin } from 'lucide-react';
import { ApiError, resolveCityFromCoords, submitVisitorEntry, type EnterVisitorResponse } from '../../services/api';
import { getDeviceCategory, prefersReducedMotion } from '../../utils/device';

interface WelcomeFormProps {
  onEntered: (res: EnterVisitorResponse) => void;
  onAdminChallenge: () => void;
}

const EMAIL_SIMPLE_REGEX = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,63}$/;

export function WelcomeForm({ onEntered, onAdminChallenge }: WelcomeFormProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const cardRef = useRef<HTMLFormElement | null>(null);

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
    const reduced = prefersReducedMotion();
    if (reduced || !titleRef.current || !cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        titleRef.current,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.72, ease: 'power3.out' }
      );
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 26, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, delay: 0.18, ease: 'power3.out' }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleShareCity = () => {
    setLocNote(null);
    setShowCityInput(true);
    if (!('geolocation' in navigator)) {
      setLocNote('Automatic city lookup is unavailable. You can type your city or leave it blank.');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await resolveCityFromCoords(pos.coords.latitude, pos.coords.longitude);
          if (res.city) {
            setCity(res.city);
            setLocNote(`City set to ${res.city}. You can edit or clear it anytime.`);
          } else {
            setLocNote('Could not detect city name. You can type it manually or continue without it.');
          }
        } catch {
          setLocNote('Could not look up city right now. Feel free to continue without it.');
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocLoading(false);
        setLocNote('Location not shared — no problem! You can type your city or continue right ahead.');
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
      setError('Please enter your name so Santa can prepare your greeting.');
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
    // Allow purely numeric input to reach the backend for server-side verification without exposing any hint.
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

      if (cardRef.current && !prefersReducedMotion()) {
        await gsap.to(cardRef.current, {
          opacity: 0,
          y: -18,
          scale: 0.94,
          duration: 0.42,
          ease: 'power2.in',
        });
      }
      onEntered(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to enter right now. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative z-20 flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pb-24 pt-6 sm:px-6 sm:pb-24 sm:pt-8"
    >
      {/* Title Block with Decorative Resting Snow */}
      <header className="mb-4 flex flex-col items-center text-center sm:mb-5">
        <div className="relative inline-block">
          {/* Organic snow resting across the top edge of the heading */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 22"
            className="pointer-events-none absolute -top-2.5 left-1/2 w-[92%] -translate-x-1/2 opacity-95 sm:-top-3.5"
          >
            <path
              d="M8 16 Q22 3 44 12 Q64 4 88 13 Q118 2 146 13 Q178 4 210 12 Q242 2 272 13 Q302 4 328 13 Q344 8 352 16 Q320 19 282 16 Q220 20 164 16 Q102 20 46 16 Z"
              fill="#F4FAFF"
            />
            <path
              d="M16 14 Q42 8 68 14 Q112 7 152 14 Q198 8 242 14 Q292 7 338 14"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <h1
            ref={titleRef}
            className="font-festive title-christmas-glow text-[clamp(2.3rem,8.5vw,4.35rem)] leading-[1.08] tracking-wide text-[#FFF8EB]"
          >
            Christmas Unwrapped
          </h1>
        </div>
        <p className="font-editorial mt-2 text-[clamp(1rem,3.4vw,1.3rem)] italic tracking-wide text-[#F4D58D] drop-shadow-[0_2px_8px_rgba(7,21,46,0.8)]">
          A little Christmas magic, just for you.
        </p>
        <p className="mt-1.5 text-sm font-medium text-[#F4FAFF]/92 drop-shadow-[0_1px_6px_rgba(7,21,46,0.9)] sm:text-[15px]">
          Santa has left a special surprise for you! 🎁
        </p>
      </header>

      {/* Ivory Christmas Invitation / Letter from Santa */}
      <form
        ref={cardRef}
        onSubmit={handleSubmit}
        noValidate
        data-snow-ignore="true"
        className="ivory-paper relative w-full max-w-[468px] rounded-[22px] border border-[#DFB968]/85 p-5 text-[#2B1F1B] sm:p-6"
      >
        {/* Subtle inner gold hairline frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] rounded-[16px] border border-[#C99B44]/55"
        />

        {/* Snow cap resting along the top edge of the invitation */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 22"
          className="pointer-events-none absolute -top-2.5 left-4 right-4 h-5 w-[calc(100%-2rem)]"
          preserveAspectRatio="none"
        >
          <path
            d="M0 18 Q28 4 64 13 Q98 3 136 14 Q182 2 224 13 Q268 4 312 13 Q352 3 386 14 L400 18 Z"
            fill="#F4FAFF"
          />
          <path
            d="M4 16 Q60 11 124 15 Q196 10 264 15 Q332 10 392 16"
            fill="none"
            stroke="#C9E9FF"
            strokeWidth="1.8"
          />
        </svg>

        {/* Holly & Berries corner ornaments */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 40"
          className="pointer-events-none absolute -left-2 -top-3 h-9 w-14 drop-shadow-[0_2px_4px_rgba(7,21,46,0.28)]"
        >
          <path d="M26 20 Q12 8 4 18 Q13 24 10 33 Q22 28 26 20 Z" fill="#124B38" />
          <path d="M30 20 Q44 6 56 16 Q46 24 50 32 Q36 28 30 20 Z" fill="#1D754E" />
          <circle cx="28" cy="21" r="4.8" fill="#C62838" />
          <circle cx="24" cy="15" r="4.1" fill="#941D2E" />
          <circle cx="33" cy="15" r="4.1" fill="#C62838" />
          <circle cx="26.5" cy="19.5" r="1.3" fill="#FFF8EB" opacity="0.7" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 46 46"
          className="pointer-events-none absolute -right-2 -top-3 h-10 w-10 drop-shadow-[0_3px_5px_rgba(148,29,46,0.35)]"
        >
          <circle cx="23" cy="23" r="15" fill="#941D2E" />
          <circle cx="23" cy="23" r="11.5" fill="none" stroke="#F4D58D" strokeWidth="1.2" opacity="0.85" />
          <path d="M23 15 L25 20.5 L30.8 20.5 L26 24 L27.8 29.5 L23 26 L18.2 29.5 L20 24 L15.2 20.5 L21 20.5 Z" fill="#F4D58D" />
        </svg>

        <div className="relative z-10 space-y-3.5 pt-2">
          <div>
            <label
              htmlFor="visitor-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-[0.09em] text-[#6B2D30]"
            >
              Your Name <span className="text-[#C62838]">*</span>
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
              className="min-h-[48px] w-full rounded-xl border border-[#C9A86A]/75 bg-[#FFFFFF]/90 px-3.5 py-2.5 text-[16px] text-[#1E1918] placeholder-[#8A7B6D] shadow-inner transition focus:border-[#C62838] focus:outline-none focus:ring-2 focus:ring-[#F4D58D]/70"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="visitor-age"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.09em] text-[#6B2D30]"
              >
                Age <span className="font-normal normal-case tracking-normal text-[#7E6E61]">(Optional)</span>
              </label>
              <input
                id="visitor-age"
                name="visitorAge"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                placeholder="Enter your age"
                value={age}
                onChange={(e) => {
                  const onlyDigits = e.target.value.replace(/[^\d]/g, '');
                  setAge(onlyDigits);
                }}
                className="min-h-[48px] w-full rounded-xl border border-[#C9A86A]/75 bg-[#FFFFFF]/90 px-3.5 py-2.5 text-[16px] text-[#1E1918] placeholder-[#8A7B6D] shadow-inner transition focus:border-[#C62838] focus:outline-none focus:ring-2 focus:ring-[#F4D58D]/70"
              />
            </div>

            <div className="sm:col-span-7">
              <label
                htmlFor="visitor-email"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.09em] text-[#6B2D30]"
              >
                Email <span className="font-normal normal-case tracking-normal text-[#7E6E61]">(Optional)</span>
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
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#C9A86A]/75 bg-[#FFFFFF]/90 px-3.5 py-2.5 text-[16px] text-[#1E1918] placeholder-[#8A7B6D] shadow-inner transition focus:border-[#C62838] focus:outline-none focus:ring-2 focus:ring-[#F4D58D]/70"
              />
            </div>
          </div>

          {isMinor && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#124B38]/30 bg-[#EBF4F0] p-2.5 text-xs leading-snug text-[#153E30]">
              <input
                type="checkbox"
                checked={minorConsent}
                onChange={(e) => setMinorConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#124B38]"
              />
              <span>
                For visitors under 13, optional email and city are skipped unless a parent or guardian confirms consent here.
              </span>
            </label>
          )}

          {/* Optional Location Sharing Control */}
          <div className="space-y-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleShareCity}
                disabled={locLoading}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#124B38]/35 bg-[#124B38]/10 px-3.5 py-2 text-xs font-semibold text-[#124B38] transition hover:bg-[#124B38]/18 active:scale-[0.98] disabled:opacity-60"
              >
                {locLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" />
                )}
                Share my city
              </button>
              <button
                type="button"
                onClick={() => setShowCityInput((v) => !v)}
                className="min-h-[44px] px-2 text-xs font-medium text-[#6C5D50] underline decoration-[#C9A86A] underline-offset-2 transition hover:text-[#2B1F1B]"
              >
                {showCityInput ? 'Hide city' : 'Type city instead'}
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
                className="min-h-[46px] w-full rounded-xl border border-[#C9A86A]/70 bg-[#FFFFFF]/90 px-3.5 py-2 text-[16px] text-[#1E1918] placeholder-[#8A7B6D] focus:border-[#124B38] focus:outline-none focus:ring-2 focus:ring-[#124B38]/20"
              />
            )}

            {locNote && (
              <p className="text-xs leading-snug text-[#5A4B3E]">{locNote}</p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#C62838]/40 bg-[#C62838]/10 px-3.5 py-2.5 text-xs font-medium text-[#8B1A26]"
            >
              {error}
            </div>
          )}

          {/* Primary Festive Button with Upper Snow Dusting */}
          <div className="relative pt-1">
            <svg
              aria-hidden="true"
              viewBox="0 0 280 12"
              className="pointer-events-none absolute -top-0.5 left-4 z-10 h-3 w-[calc(100%-2rem)]"
              preserveAspectRatio="none"
            >
              <path
                d="M0 9 Q20 1 44 7 Q72 2 102 8 Q138 1 174 8 Q210 2 246 7 Q266 3 280 9 Z"
                fill="#F4FAFF"
                opacity="0.92"
              />
            </svg>
            <button
              type="submit"
              disabled={submitting}
              className="btn-christmas-primary flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold tracking-wide text-[#FFF8EB]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#F4D58D]" />
                  Opening Wonderland…
                </>
              ) : (
                <span>Enter Wonderland 🎄</span>
              )}
            </button>
          </div>

          <p className="pt-1 text-center text-[11.5px] leading-relaxed text-[#6E5F53]">
            Submitted details are stored privately by the website owner for festive greetings and deleted automatically after retention.
          </p>
        </div>
      </form>
    </div>
  );
}
