import { useState } from 'react';
import {
  Download,
  Gift,
  KeyRound,
  Loader2,
  LogOut,
  Pencil,
  RotateCw,
  Send,
  UserCircle2,
  X,
} from 'lucide-react';
import { ApiError, updateDisplayName, type SessionResponse } from '../../services/api';

interface ProfileMenuProps {
  authenticated: boolean;
  visitorName: string;
  hasClaimedGift: boolean;
  onViewMyGift: () => void;
  onReplayDelivery: () => void;
  onSendToFriend: () => void;
  onDownloadGreeting: () => void;
  onOpenSignIn: () => void;
  onLogout: () => void;
  onNameUpdated: (session: SessionResponse) => void;
}

export function ProfileMenu({
  authenticated,
  visitorName,
  hasClaimedGift,
  onViewMyGift,
  onReplayDelivery,
  onSendToFriend,
  onDownloadGreeting,
  onOpenSignIn,
  onLogout,
  onNameUpdated,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(visitorName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !draftName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateDisplayName(draftName.trim());
      onNameUpdated(res);
      setEditing(false);
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update display name.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-snow-ignore="true" className="fixed right-4 top-4 z-[45] safe-pt sm:right-6 sm:top-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open menu"
        className="flex min-h-[40px] items-center gap-2 rounded-full border border-[#D4AF75]/35 bg-[#0B1628]/78 px-3 text-xs font-medium text-[#E8D3AA] shadow-lg backdrop-blur-md transition hover:border-[#D4AF75]/75 hover:bg-[#0B1628]/92"
      >
        <UserCircle2 className="h-4 w-4 text-[#D4AF75]" />
        <span className="max-w-[96px] truncate">
          {authenticated && visitorName ? visitorName : 'Menu'}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setOpen(false);
              setEditing(false);
            }}
          />
          <div className="luxury-panel absolute right-0 z-50 mt-2 w-[236px] rounded-[18px] p-2 text-left text-[#F4F7FA] shadow-2xl">
            {authenticated && (
              <>
                <div className="border-b border-[#D4AF75]/18 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF75]/80">Signed in as</p>
                  <p className="truncate font-display text-lg text-[#F5EFE5]">{visitorName}</p>
                </div>

                {hasClaimedGift && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onViewMyGift();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#D4AF75]" />
                    My Christmas Gift
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDraftName(visitorName);
                    setError(null);
                    setEditing(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#D4AF75]" />
                  Edit Display Name
                </button>

                {hasClaimedGift && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onReplayDelivery();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-[#D4AF75]" />
                      Replay Santa&apos;s Delivery
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onDownloadGreeting();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4AF75]" />
                      Download Greeting
                    </button>
                  </>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSendToFriend();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
            >
              <Send className="h-3.5 w-3.5 text-[#D4AF75]" />
              Send to a Friend
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenSignIn();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#F5EFE5] transition hover:bg-[#D4AF75]/12"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#D4AF75]" />
              Sign In Again
            </button>

            {authenticated && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-white/10 px-3 py-2 pt-2.5 text-xs text-[#E8B4BC] transition hover:bg-[#781C2D]/30"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            )}
          </div>
        </>
      )}

      {/* Inline Edit Display Name modal */}
      {editing && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050A12]/80 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={handleRenameSubmit} className="luxury-panel relative w-full max-w-[360px] rounded-[20px] p-5 text-[#F4F7FA]">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="absolute right-3.5 top-3.5 rounded-full p-1 text-[#E8D3AA]/75"
              aria-label="Cancel rename"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-display text-2xl text-[#F5EFE5]">Edit Display Name</h3>
            <p className="mt-1 text-[11px] font-light text-[#F4F7FA]/68">
              Your assigned lucky gift and registration record will stay unchanged.
            </p>
            <input
              type="text"
              maxLength={80}
              required
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="mt-3 min-h-[44px] w-full rounded-xl border border-[#F4F7FA]/20 bg-[#050A12]/60 px-3 text-[15px] text-[#F5EFE5] focus:border-[#D4AF75] focus:outline-none"
            />
            {error && <p className="mt-2 text-xs text-[#FFB3BC]">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[42px] flex-1 rounded-full border border-white/20 text-xs text-[#F5EFE5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-burgundy-luxe inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#F5EFE5]"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Name
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
