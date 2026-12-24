import { useState } from 'react';
import { Check, Copy, KeyRound, Loader2, X } from 'lucide-react';
import { ApiError, loginReturningVisitor, type SessionResponse } from '../../services/api';

interface ReturningVisitorModalProps {
  onSuccess: (session: SessionResponse) => void;
  onClose: () => void;
}

export function ReturningVisitorModal({ onSuccess, onClose }: ReturningVisitorModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    if (!name.trim() || !code.trim()) {
      setError('Please enter your display name and recovery code.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginReturningVisitor(name.trim(), code.trim());
      onSuccess(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to verify your details right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050A12]/80 px-4 py-6 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="returning-login-title"
    >
      <form onSubmit={handleSubmit} className="luxury-panel relative w-full max-w-[410px] rounded-[22px] p-6 text-[#F4F7FA]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF75]/25 bg-[#050A12]/55 text-[#E8D3AA]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-8">
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#D4AF75]">
            <KeyRound className="h-3.5 w-3.5" />
            Returning Visitor
          </p>
          <h2 id="returning-login-title" className="font-display mt-1.5 text-[1.9rem] font-medium text-[#F5EFE5]">
            Sign in again
          </h2>
          <p className="mt-1 text-xs font-light leading-relaxed text-[#F4F7FA]/70">
            Enter your registered display name and private recovery code to view your assigned Christmas gift.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="relogin-name" className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85">
              Display Name
            </label>
            <input
              id="relogin-name"
              type="text"
              maxLength={80}
              required
              autoComplete="name"
              placeholder="Your registered name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/55 px-3.5 text-[15px] text-[#F5EFE5] placeholder-[#F4F7FA]/35 focus:border-[#D4AF75]/80 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="relogin-code" className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85">
              Private Recovery Code
            </label>
            <input
              id="relogin-code"
              type="text"
              maxLength={32}
              required
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="CU-XXXX-XXXX-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="min-h-[46px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/55 px-3.5 font-mono text-[14px] tracking-wider text-[#E8D3AA] placeholder-[#F4F7FA]/30 focus:border-[#D4AF75]/80 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-[#9E3548]/60 bg-[#591522]/65 px-3 py-2 text-xs text-[#F5EFE5]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-burgundy-luxe mt-1 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-[#F5EFE5]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Verifying…' : 'View My Gift'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface RecoveryCodeNoticeProps {
  recoveryCode: string;
  onDismiss: () => void;
}

export function RecoveryCodeNotice({ recoveryCode, onDismiss }: RecoveryCodeNoticeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-[58] flex items-center justify-center bg-[#050A12]/68 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-code-title"
    >
      <div className="luxury-panel w-full max-w-[420px] rounded-[20px] p-5 text-center text-[#F4F7FA] shadow-2xl">
        <div className="flex items-center justify-between">
          <p
            id="recovery-code-title"
            className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#D4AF75]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Save Your Recovery Code
          </p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close recovery code notice"
            className="rounded-full p-1 text-[#F4F7FA]/60 hover:text-[#F5EFE5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-left text-xs font-light leading-relaxed text-[#F4F7FA]/75">
          Keep this private code if you want to sign in again from another device to revisit your assigned lucky gift.
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#D4AF75]/40 bg-[#050A12]/80 px-3 py-2.5">
          <code className="flex-1 select-all text-left font-mono text-[13.5px] tracking-widest text-[#E8D3AA]">
            {recoveryCode}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#12372A] px-3 text-[11px] font-medium text-[#F5EFE5] transition hover:bg-[#194A38]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#E8D3AA]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="btn-burgundy-luxe mt-4 flex min-h-[44px] w-full items-center justify-center rounded-full text-xs font-medium tracking-[0.08em] text-[#F5EFE5]"
        >
          Continue to My Gift →
        </button>
      </div>
    </div>
  );
}
