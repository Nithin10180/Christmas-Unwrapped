import { useState } from 'react';
import { Check, Copy, Eye, Gift, Link2, Loader2, Pencil, Share2, X } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { ApiError, createInvitation, type InvitationResponse } from '../../services/api';
import type { ActiveInvitation } from '../../types/experience';

interface SendToFriendModalProps {
  defaultSenderName: string;
  onClose: () => void;
  onPreviewSurprise: (previewInvite: ActiveInvitation) => void;
}

export function SendToFriendModal({
  defaultSenderName,
  onClose,
  onPreviewSurprise,
}: SendToFriendModalProps) {
  const [senderName, setSenderName] = useState(
    defaultSenderName.trim() || SITE_CONFIG.defaultSenderName
  );
  const [recipientName, setRecipientName] = useState('');
  const [personalMessage, setPersonalMessage] = useState('');
  const [editingSignature, setEditingSignature] = useState(false);

  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<InvitationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const shareUrl = created
    ? `${window.location.origin}${created.sharePath}`
    : null;

  const trimmedSender = senderName.trim() || SITE_CONFIG.defaultSenderName;
  const trimmedRecipient = recipientName.trim();
  const trimmedMsg = personalMessage.trim();

  const handleCreateLink = async () => {
    if (creating) return;
    setError(null);
    setFeedback(null);
    if (!senderName.trim()) {
      setError('Please enter your name for the signature.');
      return;
    }
    setCreating(true);
    try {
      const res = await createInvitation({
        senderName: trimmedSender,
        recipientName: trimmedRecipient || undefined,
        personalMessage: trimmedMsg || undefined,
      });
      setCreated(res);
      setFeedback('Personalised link ready to share.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not create link right now. Please try again.'
      );
    } finally {
      setCreating(false);
    }
  };

  const ensureShareUrl = async (): Promise<string | null> => {
    if (shareUrl) return shareUrl;
    await handleCreateLink();
    return null;
  };

  const handleCopy = async () => {
    const url = shareUrl ?? (await ensureShareUrl());
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback('Invitation link copied.');
      window.setTimeout(() => setFeedback(null), 2600);
    } catch {
      setFeedback('Select and copy the link shown above.');
    }
  };

  const handleWhatsApp = () => {
    if (!shareUrl) {
      setError('Create your personalised link first.');
      return;
    }
    const greetingLine = trimmedRecipient
      ? `Merry Christmas, ${trimmedRecipient}! ${trimmedSender} has prepared a special Christmas surprise for you:`
      : `${trimmedSender} has prepared a special Christmas surprise for you:`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${greetingLine} ${shareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (!shareUrl) {
      setError('Create your personalised link first.');
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Christmas Unwrapped',
          text: `${trimmedSender} left a special Christmas surprise for you.`,
          url: shareUrl,
        });
      } else {
        await handleCopy();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  };

  const handlePreview = () => {
    onPreviewSurprise({
      inviteId: created?.inviteId ?? 'preview',
      senderName: trimmedSender,
      recipientName: trimmedRecipient || null,
      personalMessage: trimmedMsg || null,
    });
  };

  return (
    <div
      data-snow-ignore="true"
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#050A12]/80 px-3.5 py-5 backdrop-blur-md safe-pt safe-pb"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-friend-title"
    >
      <div className="luxury-panel relative my-auto w-full max-w-[540px] rounded-[22px] p-5 text-[#F4F7FA] sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Send to a Friend"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF75]/25 bg-[#050A12]/55 text-[#E8D3AA] transition hover:border-[#D4AF75]/65"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#D4AF75]">
            <Gift className="h-3.5 w-3.5" />
            Share the Magic
          </p>
          <h2 id="send-friend-title" className="font-display mt-1.5 text-[1.9rem] font-medium leading-tight text-[#F5EFE5]">
            Make Someone&apos;s Christmas Special
          </h2>
          <p className="mt-1 text-xs font-light text-[#F4F7FA]/72">
            A little surprise can make someone&apos;s day.
          </p>
        </div>

        {/* Form Fields */}
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="invite-sender" className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85">
                Your Name <span className="text-[#D4AF75]">*</span>
              </label>
              <input
                id="invite-sender"
                type="text"
                maxLength={60}
                value={senderName}
                onChange={(e) => {
                  setSenderName(e.target.value);
                  setCreated(null);
                }}
                placeholder="Your name"
                className="min-h-[44px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/55 px-3 text-[15px] text-[#F5EFE5] placeholder-[#F4F7FA]/35 focus:border-[#D4AF75]/80 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="invite-recipient" className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85">
                Friend&apos;s Name <span className="font-normal normal-case tracking-normal text-[#F4F7FA]/45">(Optional)</span>
              </label>
              <input
                id="invite-recipient"
                type="text"
                maxLength={60}
                value={recipientName}
                onChange={(e) => {
                  setRecipientName(e.target.value);
                  setCreated(null);
                }}
                placeholder="Friend's name"
                className="min-h-[44px] w-full rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/55 px-3 text-[15px] text-[#F5EFE5] placeholder-[#F4F7FA]/35 focus:border-[#D4AF75]/80 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="invite-message" className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#E8D3AA]/85">
                Personal Message <span className="font-normal normal-case tracking-normal text-[#F4F7FA]/45">(Optional)</span>
              </label>
              <span className="text-[10px] text-[#F4F7FA]/45">{personalMessage.length}/300</span>
            </div>
            <textarea
              id="invite-message"
              rows={2}
              maxLength={300}
              value={personalMessage}
              onChange={(e) => {
                setPersonalMessage(e.target.value);
                setCreated(null);
              }}
              placeholder="Write a warm note for your friend…"
              className="w-full resize-none rounded-xl border border-[#F4F7FA]/16 bg-[#050A12]/55 px-3 py-2 text-[14px] text-[#F5EFE5] placeholder-[#F4F7FA]/35 focus:border-[#D4AF75]/80 focus:outline-none"
            />
          </div>
        </div>

        {/* Live Personalised Greeting Preview with inline editable signature */}
        <div className="ivory-letter mt-4 rounded-[16px] border border-[#D4AF75]/75 px-5 py-4 text-center text-[#1F1C1A]">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#781C2D]">
            Live Preview
          </p>
          <p className="font-display mt-1.5 text-[1.45rem] font-medium leading-tight text-[#1B2230]">
            {trimmedRecipient ? `Merry Christmas, ${trimmedRecipient}!` : 'Merry Christmas!'}
          </p>
          <p className="mt-1 font-display text-[14px] leading-snug text-[#3A312A]">
            {trimmedMsg
              ? `"${trimmedMsg}"`
              : 'Someone special has left a Christmas surprise waiting for you.'}
          </p>
          <div className="mt-2">
            <p className="font-display text-[11px] italic text-[#6D5F53]">With love,</p>
            {editingSignature ? (
              <div className="mt-1 inline-flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={60}
                  autoFocus
                  value={senderName}
                  onChange={(e) => {
                    setSenderName(e.target.value);
                    setCreated(null);
                  }}
                  onBlur={() => setEditingSignature(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setEditingSignature(false);
                  }}
                  className="w-40 rounded-lg border border-[#B99252] bg-white px-2 py-0.5 text-center font-display text-lg text-[#781C2D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setEditingSignature(false)}
                  className="rounded-full bg-[#12372A] p-1 text-[#F5EFE5]"
                  aria-label="Save sender signature"
                >
                  <Check className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingSignature(true)}
                className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 transition hover:bg-[#D4AF75]/15"
                title="Click to edit your sender signature"
              >
                <span className="font-signature text-[1.95rem] leading-none text-[#781C2D]">
                  {trimmedSender} ❤️
                </span>
                <Pencil className="h-3.5 w-3.5 text-[#781C2D]/60 transition group-hover:text-[#781C2D]" />
              </button>
            )}
          </div>
        </div>

        {/* Created Share URL readout */}
        {shareUrl && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#D4AF75]/38 bg-[#050A12]/65 px-3 py-2 text-xs">
            <Link2 className="h-4 w-4 shrink-0 text-[#D4AF75]" />
            <span className="flex-1 truncate text-[#E8D3AA]">{shareUrl}</span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#12372A] px-3 text-[11px] font-medium text-[#F5EFE5]"
            >
              <Copy className="h-3 w-3" />
              Copy
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl border border-[#9E3548]/60 bg-[#591522]/65 px-3 py-2 text-xs text-[#F5EFE5]">
            {error}
          </p>
        )}

        {feedback && !error && (
          <p aria-live="polite" className="mt-2.5 flex items-center justify-center gap-1 text-xs text-[#E8D3AA]">
            <Check className="h-3.5 w-3.5" />
            {feedback}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-4 flex flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleCreateLink()}
              disabled={creating}
              className="btn-burgundy-luxe flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-[13px] font-medium text-[#F5EFE5]"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4 text-[#E8D3AA]" />}
              {creating ? 'Creating Link…' : 'Create Personalised Link'}
            </button>

            <button
              type="button"
              onClick={handlePreview}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D4AF75]/45 bg-[#050A12]/50 px-4 text-[13px] font-medium text-[#E8D3AA] transition hover:border-[#D4AF75]/80"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Surprise
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleWhatsApp}
              disabled={!shareUrl}
              className="min-h-[40px] rounded-full border border-[#1D754E]/55 bg-[#12372A]/85 px-2 text-[11.5px] font-medium text-[#F5EFE5] transition hover:bg-[#194A38] disabled:opacity-45"
            >
              Share on WhatsApp
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!shareUrl}
              className="min-h-[40px] rounded-full border border-[#D4AF75]/35 bg-[#050A12]/55 px-2 text-[11.5px] font-medium text-[#E8D3AA] transition hover:border-[#D4AF75]/75 disabled:opacity-45"
            >
              Copy Link
            </button>
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              disabled={!shareUrl}
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full border border-[#D4AF75]/35 bg-[#050A12]/55 px-2 text-[11.5px] font-medium text-[#E8D3AA] transition hover:border-[#D4AF75]/75 disabled:opacity-45"
            >
              <Share2 className="h-3 w-3" />
              Native Share
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-0.5 min-h-[38px] text-xs font-light text-[#F4F7FA]/60 underline-offset-4 hover:text-[#F5EFE5] hover:underline"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
