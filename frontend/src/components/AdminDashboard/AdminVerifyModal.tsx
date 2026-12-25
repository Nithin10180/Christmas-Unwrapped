import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, X } from 'lucide-react';
import { ApiError, fetchAdminStatus, verifyAdmin } from '../../services/api';

interface AdminVerifyModalProps {
  totpRequired: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AdminVerifyModal({ totpRequired, onSuccess, onCancel }: AdminVerifyModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [challengeExpired, setChallengeExpired] = useState(false);
  const submittingRef = useRef(false);
  const pwInputRef = useRef<HTMLInputElement | null>(null);

  // Live 1-second cooldown countdown (never sends repeated requests during cooldown!)
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          // Once cooldown ends, gently verify whether challenge is still active
          void fetchAdminStatus()
            .then((st) => {
              if (!st.authenticated && !st.challengeActive) {
                setChallengeExpired(true);
                setError('Your verification session has expired. Please return to the entry screen and try again.');
              } else {
                setError(null);
              }
            })
            .catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSeconds > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard Escape closes modal cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || submittingRef.current || cooldownSeconds > 0 || challengeExpired || !password) return;
    submittingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      await verifyAdmin(password, totpRequired ? otp : undefined);
      setPassword('');
      setOtp('');
      onSuccess();
    } catch (err) {
      setPassword('');
      setOtp('');
      if (err instanceof ApiError) {
        if (err.status === 429) {
          const secs = err.retryAfter && err.retryAfter > 0 ? err.retryAfter : 60;
          setCooldownSeconds(secs);
          setError(null);
        } else if (err.status === 401 && err.errorCode === 'challenge_expired') {
          setChallengeExpired(true);
          setError('Your verification session has expired. Please return to the entry screen and try again.');
        } else if (err.status === 401) {
          setError(err.message || 'Verification failed. Please check your password and try again.');
          pwInputRef.current?.focus();
        } else if (err.status === 503) {
          setError('Authentication service is temporarily unavailable. Please try again later.');
        } else if (err.status === 0) {
          setError('Connection error. Please check your network and try again.');
        } else {
          setError(err.message || 'Verification failed.');
        }
      } else {
        setError('Connection error. Please try again later.');
      }
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <div
      data-snow-ignore="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030A18]/80 px-4 backdrop-blur-md"
    >
      <div className="luxury-panel relative w-full max-w-sm rounded-[20px] p-6 text-[#F5EFE5]">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close verification"
          className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full text-[#F4FAFF]/70 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF75]/50"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF75]/45 bg-[#781C2D]/30 text-[#E8D3AA]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 id="verify-modal-title" className="font-display text-2xl font-medium leading-tight text-[#F5EFE5]">
              Private Verification
            </h2>
            <p className="text-xs text-[#C9E9FF]/75">
              Please confirm your credentials to continue.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="verify-password"
              className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/90"
            >
              Password
            </label>
            <div className="relative">
              <input
                ref={pwInputRef}
                id="verify-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                autoFocus
                disabled={cooldownSeconds > 0 || challengeExpired}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#D4AF75]/32 bg-[#050A12]/72 py-2.5 pl-3.5 pr-11 text-[16px] text-[#F5EFE5] placeholder-[#C9E9FF]/35 focus:border-[#D4AF75] focus:outline-none focus:ring-2 focus:ring-[#D4AF75]/25 disabled:opacity-55"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#E8D3AA]/70 transition hover:bg-white/10 hover:text-[#F5EFE5]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {totpRequired && (
            <div>
              <label
                htmlFor="verify-otp"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/90"
              >
                One-Time Code
              </label>
              <input
                id="verify-otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                required
                disabled={cooldownSeconds > 0 || challengeExpired}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
                className="min-h-[48px] w-full rounded-xl border border-[#D4AF75]/32 bg-[#050A12]/72 px-3.5 py-2.5 text-[16px] tracking-[0.25em] text-[#F5EFE5] placeholder-[#C9E9FF]/35 focus:border-[#D4AF75] focus:outline-none focus:ring-2 focus:ring-[#D4AF75]/25 disabled:opacity-55"
                placeholder="000000"
              />
            </div>
          )}

          {cooldownSeconds > 0 && (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-[#D4AF75]/45 bg-[#D4AF75]/12 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#F5E4B8]"
            >
              <p className="font-medium">Too many verification attempts.</p>
              <p className="mt-0.5 tabular-nums">
                Please try again in <span className="font-semibold text-[#FFE9B2]">{formatCountdown(cooldownSeconds)}</span>.
              </p>
            </div>
          )}

          {error && cooldownSeconds === 0 && (
            <p
              role="alert"
              className="rounded-xl border border-[#9E3548]/60 bg-[#591522]/60 px-3 py-2 text-xs leading-relaxed text-[#FFD7DA]"
            >
              {error}
            </p>
          )}

          {!challengeExpired ? (
            <button
              type="submit"
              disabled={loading || cooldownSeconds > 0 || !password}
              className="btn-burgundy-luxe flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-medium tracking-wide text-[#F5EFE5]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {cooldownSeconds > 0 ? `Retry in ${formatCountdown(cooldownSeconds)}` : 'Verify & Continue'}
            </button>
          ) : null}

          <div className="flex items-center justify-center gap-3 pt-0.5">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4AF75]/32 bg-transparent px-4 text-xs font-medium text-[#E8D3AA]/90 transition hover:border-[#D4AF75] hover:text-[#F5EFE5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {challengeExpired ? 'Return to Welcome Screen' : 'Cancel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
