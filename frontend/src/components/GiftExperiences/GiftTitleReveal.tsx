interface GiftTitleRevealProps {
  giftNumber: string;
  giftTitle: string;
  subtitle: string;
  recipientName?: string;
  isGoldenTreasure?: boolean;
}

export function GiftTitleReveal({
  giftNumber,
  giftTitle,
  subtitle,
  recipientName,
  isGoldenTreasure = false,
}: GiftTitleRevealProps) {
  return (
    <div className="mb-3 text-center">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#D4AF75]">
        {isGoldenTreasure && recipientName
          ? `Congratulations, ${recipientName}!`
          : 'Your Christmas Surprise'}
      </p>
      <div className="mt-1 inline-flex items-center gap-2 rounded-full border border-[#D4AF75]/55 bg-[#0B1628]/75 px-3.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8D3AA]">
        <span>Gift No. {giftNumber}</span>
      </div>
      <h1
        className={`font-display title-cinema-shadow mt-2 text-[clamp(1.65rem,5.4vw,2.35rem)] font-medium leading-tight tracking-[-0.01em] ${
          isGoldenTreasure ? 'text-[#F8E2A6]' : 'text-[#F5EFE5]'
        }`}
      >
        {giftTitle}
      </h1>
      <p className="mx-auto mt-1 max-w-[440px] font-display text-[13.5px] italic text-[#F4F7FA]/82 sm:text-[15px]">
        {subtitle}
      </p>
    </div>
  );
}
