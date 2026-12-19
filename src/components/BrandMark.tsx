interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BRAND_LOGO_SRC = '/assets/aistudio/20261218_214129_0000_37ec0024.png';

export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  const radius = size >= 44 ? 'rounded-2xl' : 'rounded-lg';
  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 overflow-hidden ${radius} border border-black/10 bg-[#1A1A1A] dark:border-white/10 ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="Guddusi"
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export function AgentMark({ size = 28, className = '' }: BrandMarkProps) {
  return <BrandMark size={size} className={className} />;
}
