import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Download, ImagePlus, Trash2 } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

/**
 * Gift 08 — A Christmas Blessing.
 * Peaceful illuminated golden cross & star beneath heavenly light rays.
 * Includes optional 100% LOCAL personal photo upload to generate a downloadable
 * personalised Christmas Blessing Card (processed strictly on-device — NEVER uploaded!).
 */
export function ChristmasBlessing({ recipientName, senderName, replayNonce }: GiftVisualProps) {
  const raysRef = useRef<SVGGElement | null>(null);
  const crossRef = useRef<SVGGElement | null>(null);
  const leftCloudRef = useRef<SVGGElement | null>(null);
  const rightCloudRef = useRef<SVGGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(leftCloudRef.current, { x: 26 }, { x: -16, duration: 2.0, ease: 'power2.out' });
      gsap.fromTo(rightCloudRef.current, { x: -26 }, { x: 16, duration: 2.0, ease: 'power2.out' });
      gsap.fromTo(raysRef.current, { opacity: 0 }, { opacity: 0.9, duration: 1.5, delay: 0.35, ease: 'power2.out' });
      gsap.fromTo(crossRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.3, delay: 0.5, ease: 'power3.out' });
    });
    return () => ctx.revert();
  }, [replayNonce]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadBlessingCard = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d')!;

      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#091529');
      bg.addColorStop(0.5, '#132642');
      bg.addColorStop(1, '#08111F');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Heavenly light halo
      const halo = ctx.createRadialGradient(540, 320, 40, 540, 320, 460);
      halo.addColorStop(0, 'rgba(255,244,200,0.48)');
      halo.addColorStop(0.55, 'rgba(212,175,117,0.16)');
      halo.addColorStop(1, 'rgba(19,38,66,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Gold double frame
      ctx.strokeStyle = 'rgba(212,175,117,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, 984, 1254);
      ctx.strokeStyle = 'rgba(248,230,180,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, 952, 1222);

      // Draw optional local photo in circular medallion
      let textStartY = 580;
      if (photoDataUrl) {
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => {
            ctx.save();
            ctx.beginPath();
            ctx.arc(540, 420, 175, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            const scale = Math.max(350 / img.width, 350 / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, 540 - dw / 2, 420 - dh / 2, dw, dh);
            ctx.restore();
            ctx.strokeStyle = '#E8D3AA';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(540, 420, 178, 0, Math.PI * 2);
            ctx.stroke();
            textStartY = 670;
            res();
          };
          img.onerror = () => res();
          img.src = photoDataUrl;
        });
      }

      // Cross & Star above
      ctx.fillStyle = '#FCE6A4';
      ctx.fillRect(528, 126, 24, photoDataUrl ? 84 : 180);
      ctx.fillRect(photoDataUrl ? 498 : 470, photoDataUrl ? 156 : 182, photoDataUrl ? 84 : 140, 22);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#E8D3AA';
      ctx.font = '600 28px "Manrope", sans-serif';
      ctx.fillText('A CHRISTMAS BLESSING', 540, textStartY);

      ctx.fillStyle = '#FFF8EB';
      ctx.font = 'italic 58px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`Dear ${recipientName.trim() || 'Friend'},`, 540, textStartY + 86);

      ctx.fillStyle = 'rgba(244,247,250,0.92)';
      ctx.font = '400 34px "Cormorant Garamond", Georgia, serif';
      const lines = [
        'May Jesus bless you and your loved ones',
        'with peace, good health, courage and grace.',
        'May His light guide every step you take',
        'this Christmas and in the year ahead.',
      ];
      lines.forEach((ln, i) => ctx.fillText(ln, 540, textStartY + 162 + i * 52));

      ctx.fillStyle = '#E8D3AA';
      ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`${SITE_CONFIG.signatureLabel} ${senderName.trim() || SITE_CONFIG.defaultSenderName}`, 540, 1185);

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Christmas-Blessing-Card.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 300 245" className="h-[200px] w-[250px] sm:h-[224px] sm:w-[280px]">
          <defs>
            <radialGradient id="blHalo" cx="50%" cy="38%" r="55%">
              <stop offset="0%" stopColor="#FFF6DB" stopOpacity="0.62" />
              <stop offset="48%" stopColor="#D4AF75" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#050A12" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="blCross" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF3D2" />
              <stop offset="50%" stopColor="#D4AF75" />
              <stop offset="100%" stopColor="#8E6B34" />
            </linearGradient>
          </defs>

          <circle cx="150" cy="108" r="118" fill="url(#blHalo)" />

          <g ref={raysRef} opacity="0.85">
            {[15, 42, 72, 108, 138, 165].map((deg) => (
              <polygon
                key={deg}
                points="150,92 141,-20 159,-20"
                fill="#F5DFAB"
                opacity="0.12"
                transform={`rotate(${deg - 90} 150 92)`}
              />
            ))}
          </g>

          <polygon points="150,24 156,42 174,48 156,54 150,72 144,54 126,48 144,42" fill="#FFF8E2" />

          <g ref={crossRef}>
            <rect x="140" y="76" width="20" height="122" rx="4" fill="url(#blCross)" stroke="#FFF5D9" strokeWidth="1" />
            <rect x="108" y="108" width="84" height="18" rx="4" fill="url(#blCross)" stroke="#FFF5D9" strokeWidth="1" />
            <line x1="150" y1="82" x2="150" y2="192" stroke="#FFFDF4" strokeOpacity="0.48" strokeWidth="2" />
          </g>

          <g ref={leftCloudRef} opacity="0.34">
            <ellipse cx="78" cy="192" rx="58" ry="22" fill="#D7E4F2" />
            <ellipse cx="108" cy="182" rx="42" ry="18" fill="#E9F0F8" />
          </g>
          <g ref={rightCloudRef} opacity="0.34">
            <ellipse cx="222" cy="194" rx="58" ry="22" fill="#D7E4F2" />
            <ellipse cx="192" cy="184" rx="42" ry="18" fill="#E9F0F8" />
          </g>
        </svg>

        {photoDataUrl && (
          <div className="absolute bottom-5 h-24 w-24 overflow-hidden rounded-full border-2 border-[#E8D3AA] shadow-[0_0_24px_rgba(255,232,166,0.55)]">
            <img src={photoDataUrl} alt="Personalised blessing photo preview" className="h-full w-full object-cover" />
          </div>
        )}
      </div>

      {/* Optional 100% local on-device photo personalisation */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D4AF75]/50 bg-[#0B1628]/80 px-3.5 text-[11px] font-medium text-[#E8D3AA] hover:border-[#E8D3AA]"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {photoDataUrl ? 'Change Photo (Private)' : 'Add Optional Photo (Private)'}
        </button>

        {photoDataUrl && (
          <button
            type="button"
            onClick={() => setPhotoDataUrl(null)}
            aria-label="Remove uploaded photo"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#9E3548]/55 bg-[#591522]/45 px-3 text-[11px] text-[#FFD7DB]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleDownloadBlessingCard()}
          disabled={downloading}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#1D754E]/60 bg-[#12372A]/85 px-3.5 text-[11px] font-medium text-[#F5EFE5] hover:bg-[#194A38]"
        >
          <Download className="h-3.5 w-3.5 text-[#E8D3AA]" />
          {downloading ? 'Saving…' : 'Download Blessing Card'}
        </button>
      </div>
      <p className="mt-1 text-[10px] text-[#C9E9FF]/55">
        Optional photo stays strictly on your device — never uploaded.
      </p>
    </div>
  );
}
