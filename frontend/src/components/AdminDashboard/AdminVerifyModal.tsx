import { useState } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { ApiError, verifyAdmin } from '../../services/api';

interface AdminVerifyModalProps {
  totpRequired: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

export function AdminVerifyModal({ totpRequired, onSuccess, onCancel }: AdminVerifyModalProps) {
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !password) return;
    setLoading(true);
    setError(null);
    try {
      await verifyAdmin(password, totpRequired ? otp : undefined);
      setPassword('');
      setOtp('');
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030A18]/78 px-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-[#F4D58D]/45 bg-[#0A1D3B] p-6 text-[#FFF8EB] shadow-[0_28px_70px_rgba(0,0,0,0.72)]">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close verification"
          className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full text-[#F4FAFF]/70 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F4D58D]/40 bg-[#C62838]/25 text-[#F4D58D]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-editorial text-lg font-bold text-[#FFF8EB]">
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
              className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#F4D58D]/90"
            >
              Password
            </label>
            <input
              id="verify-password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#F4D58D]/30 bg-[#061229] px-3.5 py-2.5 text-[16px] text-[#FFF8EB] placeholder-[#C9E9FF]/35 focus:border-[#F4D58D] focus:outline-none focus:ring-2 focus:ring-[#F4D58D]/25"
              placeholder="Enter password"
            />
          </div>

          {totpRequired && (
            <div>
              <label
                htmlFor="verify-otp"
                className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#F4D58D]/90"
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
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
                className="min-h-[48px] w-full rounded-xl border border-[#F4D58D]/30 bg-[#061229] px-3.5 py-2.5 text-[16px] tracking-[0.25em] text-[#FFF8EB] placeholder-[#C9E9FF]/35 focus:border-[#F4D58D] focus:outline-none focus:ring-2 focus:ring-[#F4D58D]/25"
                placeholder="000000"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-[#C62838]/50 bg-[#C62838]/20 px-3 py-2 text-xs text-[#FFD7DA]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="btn-christmas-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-[#FFF8EB]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Verify &amp; Continue
          </button>
        </form>
      </div>
    </div>
  );
}
